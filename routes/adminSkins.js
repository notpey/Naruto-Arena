const express = require('express');
const skinRules = require('../services/skinRules');
const { normalizeImgurUrl } = require('../services/cosmeticsRules');

// ACP: the Black Market skin catalog. Images are Imgur links, checked before anything is saved.
module.exports = function createAdminSkinsRouter(context = {}) {
    const router = express.Router();
    const {
        usersCollection,
        skinsService,
        inspectRemoteImage,
        // The live roster (active, not retired), in roster order.
        getCharacters = () => [],
    } = context;
    const requireSession = typeof context.requireSession === 'function' ? context.requireSession : (req, res, next) => next();
    const adminOnly = (req, res, next) => {
        if (String(req.authUser?.role || '').trim().toLowerCase() !== 'admin') {
            return res.status(403).json({ error: 'Admin access required.' });
        }
        return next();
    };

    const findCharacter = (characterId) => getCharacters().find((character) => character?.characterId === characterId) || null;

    const countOwners = async () => {
        if (!usersCollection || typeof usersCollection.aggregate !== 'function') return {};
        const rows = await usersCollection.aggregate([
            { $project: { ids: { $ifNull: ['$profile.inventory.skins', []] } } },
            { $unwind: '$ids' },
            { $group: { _id: '$ids', count: { $sum: 1 } } },
        ]).toArray();
        return Object.fromEntries(rows.map((row) => [row._id, row.count]));
    };

    const inspect = async (url) => {
        if (typeof inspectRemoteImage !== 'function') return { errors: [], warnings: [] };
        let info;
        try {
            info = await inspectRemoteImage(url);
        } catch (error) {
            return { errors: [`Couldn't load that image from Imgur (${error.message || 'unreachable'}).`], warnings: [] };
        }
        return { info, ...skinRules.checkSkinImage(info) };
    };

    // Checks every image the save adds or changes; unchanged links were checked when first saved.
    const checkImages = async (skin, existing) => {
        const character = findCharacter(skin.characterId);
        const skillNames = new Map((character?.skills || []).map((skill) => [skill.id, skill.name || skill.id]));
        const pending = [];
        if (skin.facePicture && skin.facePicture !== existing?.facePicture) pending.push(['Character picture', skin.facePicture]);
        Object.entries(skin.skillImages || {}).forEach(([skillId, url]) => {
            if (url !== existing?.skillImages?.[skillId]) pending.push([skillNames.get(skillId) || skillId, url]);
        });
        const errors = [];
        const warnings = [];
        for (const [label, url] of pending) {
            const check = await inspect(url);
            check.errors.forEach((message) => errors.push(`${label}: ${message}`));
            check.warnings.forEach((message) => warnings.push(`${label}: ${message}`));
        }
        return { errors, warnings };
    };

    const findDuplicateName = (catalog, skin) => catalog.find((entry) => entry && entry.id !== skin.id &&
        String(entry.name || '').toLowerCase() === String(skin.name || '').toLowerCase());

    router.get('/skins', requireSession, adminOnly, async (req, res) => {
        try {
            const [skins, owners] = await Promise.all([skinsService.loadCatalog(), countOwners().catch(() => ({}))]);
            return res.json({
                ok: true,
                skins,
                owners,
                characters: getCharacters().map((character) => ({
                    characterId: character.characterId,
                    name: character.name || character.characterId,
                    facePicture: character.facePicture || '',
                    skills: (Array.isArray(character.skills) ? character.skills : [])
                        .filter((skill) => skill && skill.id)
                        .map((skill) => ({
                            id: skill.id,
                            name: skill.name || skill.id,
                            skillimage: skill.skillimage || '',
                            alternate: Boolean(skill.omitFromSelectionViewer),
                        })),
                })),
            });
        } catch (error) {
            console.error('Admin skins load error:', error);
            return res.status(500).json({ error: 'Unable to load the Black Market.' });
        }
    });

    router.post('/skins/inspect-image', requireSession, adminOnly, async (req, res) => {
        const normalized = normalizeImgurUrl(req.body?.url);
        if (normalized.error) return res.status(400).json({ error: normalized.error });
        const check = await inspect(normalized.url);
        return res.json({ ok: check.errors.length === 0, imageUrl: normalized.url, ...(check.info || {}), errors: check.errors, warnings: check.warnings });
    });

    router.post('/skins', requireSession, adminOnly, async (req, res) => {
        try {
            const { skin, errors } = skinRules.validateSkinInput(req.body || {}, null, findCharacter);
            if (!skin.facePicture && !errors.length) errors.push('A character picture is required.');
            if (errors.length) return res.status(400).json({ error: errors.join(' ') });
            const catalog = await skinsService.loadCatalog();
            if (findDuplicateName(catalog, skin)) return res.status(400).json({ error: `Another skin is already named “${skin.name}”.` });
            const images = await checkImages(skin, null);
            if (images.errors.length) return res.status(400).json({ error: images.errors.join(' ') });
            const now = new Date();
            const saved = { ...skin, id: skinRules.createSkinId(skin.name), createdAt: now, updatedAt: now };
            await skinsService.upsertSkin(saved, req.authUser.username);
            return res.json({
                ok: true,
                skin: saved,
                warnings: images.warnings,
                message: `Saved ${saved.name}${saved.status === 'live' ? ' (live in the Black Market)' : ' as a draft'}.`,
            });
        } catch (error) {
            console.error('Admin skin create error:', error);
            return res.status(500).json({ error: 'Unable to save that skin.' });
        }
    });

    router.patch('/skins/:skinId', requireSession, adminOnly, async (req, res) => {
        try {
            const existing = await skinsService.findSkin(req.params.skinId);
            if (!existing) return res.status(404).json({ error: 'That skin no longer exists.' });
            const { skin, errors } = skinRules.validateSkinInput(req.body || {}, existing, findCharacter);
            if (!skin.facePicture && !errors.length) errors.push('A character picture is required.');
            if (errors.length) return res.status(400).json({ error: errors.join(' ') });
            const catalog = await skinsService.loadCatalog();
            if (findDuplicateName(catalog, skin)) return res.status(400).json({ error: `Another skin is already named “${skin.name}”.` });
            if (skin.status === 'draft' && skinRules.getSkinStatus(existing) !== 'draft') {
                const owners = (await countOwners().catch(() => ({})))[existing.id] || 0;
                if (owners > 0) {
                    return res.status(409).json({ error: `${owners} player${owners === 1 ? ' owns' : 's own'} ${existing.name}, so it can't go back to drafts. Retire it instead.` });
                }
            }
            const images = await checkImages(skin, existing);
            if (images.errors.length) return res.status(400).json({ error: images.errors.join(' ') });
            const saved = { ...skin, id: existing.id, updatedAt: new Date() };
            await skinsService.upsertSkin(saved, req.authUser.username);
            return res.json({ ok: true, skin: saved, warnings: images.warnings, message: `Saved ${saved.name}. Battles that already started keep the old pictures.` });
        } catch (error) {
            console.error('Admin skin update error:', error);
            return res.status(500).json({ error: 'Unable to save that skin.' });
        }
    });

    router.delete('/skins/:skinId', requireSession, adminOnly, async (req, res) => {
        try {
            const existing = await skinsService.findSkin(req.params.skinId);
            if (!existing) return res.status(404).json({ error: 'That skin no longer exists.' });
            const owners = (await countOwners().catch(() => ({})))[existing.id] || 0;
            if (owners > 0) {
                return res.status(409).json({ error: `${owners} player${owners === 1 ? ' owns' : 's own'} ${existing.name}. Retire it instead so they keep it.` });
            }
            await skinsService.deleteSkin(existing.id, req.authUser.username);
            return res.json({ ok: true, message: `Deleted ${existing.name}.` });
        } catch (error) {
            console.error('Admin skin delete error:', error);
            return res.status(500).json({ error: 'Unable to delete that skin.' });
        }
    });

    return router;
};
