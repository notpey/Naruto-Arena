const express = require('express');
const { MASTERY_MODES, NUMERALS, MasteryError, describeMastery } = require('../services/characterMastery');

// Character Mastery pages: a player's own progress, other players' public progress, and the ACP
// settings and per-player adjustments. XP is only ever paid by the server when a match ends.
module.exports = function createMasteryRouter(context = {}) {
    const router = express.Router();
    const {
        masteryService,
        getUsersCollection = () => null,
        getRoster = () => [],
        // Characters hidden from players (staff-only tests): never listed on a player-facing page.
        getHiddenCharacterIds = async () => new Set(),
        localizeArtwork = (character) => character,
    } = context;
    const requireSession = typeof context.requireSession === 'function' ? context.requireSession : (req, res, next) => next();
    const optionalSession = typeof context.optionalSession === 'function' ? context.optionalSession : (req, res, next) => next();
    const adminOnly = (req, res, next) => {
        if (String(req.authUser?.role || '').trim().toLowerCase() !== 'admin') {
            return res.status(403).json({ error: 'Admin access required.' });
        }
        return next();
    };

    const sendError = (res, error, fallback) => {
        if (error instanceof MasteryError) return res.status(error.status).json({ error: error.message });
        console.error(`${fallback}:`, error);
        return res.status(500).json({ error: `${fallback}.` });
    };

    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const findUser = async (username) => {
        const users = getUsersCollection();
        const name = typeof username === 'string' ? username.trim().slice(0, 64) : '';
        if (!users || !name) return null;
        return (await users.findOne({ usernameLower: name.toLowerCase() }, { projection: { _id: 1, username: 1 } }))
            || users.findOne({ username: name }, { projection: { _id: 1, username: 1 } });
    };

    const rosterById = () => new Map((Array.isArray(getRoster()) ? getRoster() : [])
        .filter((character) => character?.characterId)
        .map((character) => [character.characterId, character]));

    const levelsView = (config) => config.levels.map((level, index) => ({ ...level, numeral: NUMERALS[index] }));

    // One player's mastery, as the profile page and the ACP show it.
    const buildOverview = async (user, viewer, { includeUnlisted = false } = {}) => {
        const { config, characters } = await masteryService.getUserMastery(String(user._id));
        const roster = rosterById();
        const staff = ['admin', 'global_moderator', 'moderator'].includes(String(viewer?.role || '').trim().toLowerCase());
        const hidden = includeUnlisted || staff ? new Set() : await getHiddenCharacterIds();
        const rows = characters
            .filter((entry) => entry.xp > 0 || includeUnlisted)
            .filter((entry) => !hidden.has(entry.characterId))
            .map((entry) => {
                const character = roster.get(entry.characterId);
                const art = character ? localizeArtwork(character) : null;
                return {
                    ...entry,
                    name: character?.name || entry.characterId,
                    facePicture: art?.facePicture || '',
                };
            });
        const byLevel = config.levels.map(() => 0);
        rows.forEach((row) => { byLevel[row.level] += 1; });
        return {
            ok: true,
            enabled: config.enabled,
            username: user.username,
            levels: levelsView(config),
            totals: {
                xp: rows.reduce((sum, row) => sum + row.xp, 0),
                charactersWithProgress: rows.filter((row) => row.xp > 0).length,
                maxed: rows.filter((row) => row.maxed).length,
                byLevel,
            },
            characters: rows,
        };
    };

    // ---------- players ----------

    router.get('/api/mastery', requireSession, async (req, res) => {
        try {
            const user = await findUser(req.authUser?.username);
            if (!user) return res.status(404).json({ error: 'Player not found.' });
            return res.json(await buildOverview(user, req.authUser));
        } catch (error) {
            return sendError(res, error, 'Unable to load character mastery');
        }
    });

    router.get('/api/users/:username/mastery', optionalSession, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            const user = await findUser(req.params?.username);
            if (!user) return res.status(404).json({ error: 'Player not found.' });
            return res.json(await buildOverview(user, req.authUser || null));
        } catch (error) {
            return sendError(res, error, 'Unable to load character mastery');
        }
    });

    // ---------- ACP ----------

    router.get('/api/admin/mastery/config', requireSession, adminOnly, async (req, res) => {
        try {
            const config = await masteryService.loadConfig({ fresh: true });
            return res.json({
                ok: true,
                config,
                modes: MASTERY_MODES,
                numerals: NUMERALS,
                characters: (Array.isArray(getRoster()) ? getRoster() : [])
                    .filter((character) => character?.characterId)
                    .map((character) => ({ characterId: character.characterId, name: character.name || character.characterId, retired: character.retired === true })),
            });
        } catch (error) {
            return sendError(res, error, 'Unable to load the mastery settings');
        }
    });

    router.put('/api/admin/mastery/config', requireSession, adminOnly, async (req, res) => {
        try {
            const config = await masteryService.saveConfig(req.body?.config ?? req.body, req.authUser.username);
            return res.json({ ok: true, config, message: 'Mastery settings saved. Award changes apply to battles that end from now on.' });
        } catch (error) {
            return sendError(res, error, 'Unable to save the mastery settings');
        }
    });

    router.get('/api/admin/mastery/players', requireSession, adminOnly, async (req, res) => {
        try {
            const users = getUsersCollection();
            const search = typeof req.query?.search === 'string' ? req.query.search.trim().toLowerCase().slice(0, 64) : '';
            if (!users || !search) return res.json({ ok: true, players: [] });
            const found = await users
                .find({ usernameLower: { $regex: `^${escapeRegex(search)}` } }, { projection: { _id: 0, username: 1 } })
                .limit(15)
                .toArray();
            return res.json({ ok: true, players: found.map((user) => user.username).filter(Boolean) });
        } catch (error) {
            return sendError(res, error, 'Unable to search players');
        }
    });

    router.get('/api/admin/mastery/players/:username', requireSession, adminOnly, async (req, res) => {
        try {
            const user = await findUser(req.params?.username);
            if (!user) return res.status(404).json({ error: 'Player not found.' });
            const overview = await buildOverview(user, req.authUser, { includeUnlisted: true });
            return res.json({ ...overview, log: await masteryService.listLog(String(user._id)) });
        } catch (error) {
            return sendError(res, error, "Unable to load that player's mastery");
        }
    });

    router.post('/api/admin/mastery/players/:username/characters/:characterId', requireSession, adminOnly, async (req, res) => {
        try {
            const user = await findUser(req.params?.username);
            if (!user) return res.status(404).json({ error: 'Player not found.' });
            const characterId = String(req.params?.characterId || '').trim();
            const character = rosterById().get(characterId);
            if (!character) return res.status(404).json({ error: 'That character is not in the roster.' });
            const entry = await masteryService.adjust({
                userId: String(user._id),
                username: user.username,
                characterId,
                action: req.body?.action,
                amount: req.body?.amount,
                reason: req.body?.reason,
                by: req.authUser.username,
            });
            const { levels } = await masteryService.loadConfig();
            const now = describeMastery(entry.after, levels);
            return res.json({
                ok: true,
                entry,
                mastery: { characterId, ...now },
                message: `${character.name || characterId} now has ${entry.after.toLocaleString('en-US')} Mastery XP (${now.label}).`,
            });
        } catch (error) {
            return sendError(res, error, "Unable to change that character's mastery");
        }
    });

    return router;
};
