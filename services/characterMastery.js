// Character Mastery: permanent, per-player, per-character progression earned by playing.
//
// Mastery never changes how a character plays. A player's mastery with a character is one number,
// their cumulative Mastery XP; the level is always worked out from that number and the configured
// thresholds, so changing a threshold re-levels everyone without touching their XP.
//
// Storage (MongoDB):
//   character_mastery      one record per player and character: { userId, characterId, xp,
//                          createdAt, updatedAt, recentMatchIds }. A missing record means 0 XP.
//   character_mastery_awards one record per player per match that paid Mastery XP. Unique on
//                          (matchId, userId), it is what stops a match paying twice, and it is the
//                          marker a future historical backfill would check before paying a match.
//   character_mastery_log  admin adjustments and resets, with the reason and who made them.
//   app_state 'character_mastery_config'  the ACP settings.
//
// Records are keyed by the account's _id (not the username, which admins can change) and by the
// stable characterId (not the name), so renames, rebalances and retirements never touch mastery.

const MASTERY_CONFIG_KEY = 'character_mastery_config';
const LEVEL_COUNT = 6;
const NUMERALS = ['0', 'I', 'II', 'III', 'IV', 'V'];
const MAX_AWARD_XP = 100000;
const MAX_THRESHOLD_XP = 100000000;
const MAX_ADJUSTMENT_XP = 10000000;
const LEVEL_NAME_LIMIT = 30;
const REASON_MIN = 3;
const REASON_LIMIT = 200;
// How many recent match ids each record remembers. The awards ledger is the main guard against
// paying a match twice; this per-record list makes each character's XP update safe on its own.
const RECENT_MATCH_MEMORY = 20;

// Every match mode the server plays. Which of them pay Mastery XP is an ACP setting.
const MASTERY_MODES = [
    { id: 'ladder', label: 'Ladder battles' },
    { id: 'quick', label: 'Quick battles' },
    { id: 'private', label: 'Private battles' },
    { id: 'war', label: 'Clan war battles' },
    { id: 'training', label: 'Training dummy (practice)' },
    { id: 'tower', label: 'Tower battles' },
];
const MODE_IDS = MASTERY_MODES.map((mode) => mode.id);

const DEFAULT_MASTERY_CONFIG = Object.freeze({
    enabled: true,
    winXp: 150,
    lossXp: 100,
    eligibleModes: ['ladder', 'quick'],
    levels: [
        { name: 'Unmastered', xp: 0 },
        { name: 'Recognition', xp: 500 },
        { name: 'Proficiency', xp: 1500 },
        { name: 'Expertise', xp: 3500 },
        { name: 'Devotion', xp: 6500 },
        { name: 'Perfection', xp: 10000 },
    ],
});

class MasteryError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const clone = (value) => JSON.parse(JSON.stringify(value));
const toXp = (value) => Math.max(0, Math.floor(Number(value) || 0));

// ---------- configuration ----------

const readWholeNumber = (value, label, min, max) => {
    const number = typeof value === 'string' && value.trim() !== '' ? Number(value.replace(/,/g, '')) : value;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < min || number > max) {
        throw new MasteryError(400, `${label} must be a whole number from ${min.toLocaleString('en-US')} to ${max.toLocaleString('en-US')}.`);
    }
    return number;
};

// Checks an ACP save and returns the clean settings. Throws a MasteryError explaining the first
// problem in plain words. Fields left out keep their current value.
const validateMasteryConfig = (input, current = DEFAULT_MASTERY_CONFIG) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new MasteryError(400, 'Send the mastery settings to save.');
    }
    const base = normalizeMasteryConfig(current);
    const next = clone(base);

    if (input.enabled !== undefined) {
        if (typeof input.enabled !== 'boolean') throw new MasteryError(400, 'Choose whether mastery is on or off.');
        next.enabled = input.enabled;
    }
    if (input.winXp !== undefined) next.winXp = readWholeNumber(input.winXp, 'Mastery XP for a win', 0, MAX_AWARD_XP);
    if (input.lossXp !== undefined) next.lossXp = readWholeNumber(input.lossXp, 'Mastery XP for a loss', 0, MAX_AWARD_XP);

    if (input.eligibleModes !== undefined) {
        if (!Array.isArray(input.eligibleModes)) throw new MasteryError(400, 'Choose which battle types give Mastery XP.');
        const unknown = input.eligibleModes.find((mode) => !MODE_IDS.includes(mode));
        if (unknown !== undefined) throw new MasteryError(400, `"${String(unknown).slice(0, 30)}" is not a battle type.`);
        next.eligibleModes = MODE_IDS.filter((mode) => input.eligibleModes.includes(mode));
    }

    if (input.levels !== undefined) {
        if (!Array.isArray(input.levels) || input.levels.length !== LEVEL_COUNT) {
            throw new MasteryError(400, `Mastery has exactly ${LEVEL_COUNT} levels (0 to V).`);
        }
        next.levels = input.levels.map((level, index) => {
            const name = typeof level?.name === 'string' ? level.name.trim().replace(/\s+/g, ' ') : '';
            if (!name) throw new MasteryError(400, `Give Mastery ${NUMERALS[index]} a name.`);
            if (name.length > LEVEL_NAME_LIMIT) {
                throw new MasteryError(400, `Mastery ${NUMERALS[index]}'s name can be at most ${LEVEL_NAME_LIMIT} characters.`);
            }
            const xp = index === 0 ? 0 : readWholeNumber(level?.xp, `The XP needed for Mastery ${NUMERALS[index]}`, 1, MAX_THRESHOLD_XP);
            if (index === 0 && level?.xp !== undefined && Number(level.xp) !== 0) {
                throw new MasteryError(400, 'Mastery 0 always starts at 0 XP.');
            }
            return { name, xp };
        });
        for (let index = 1; index < LEVEL_COUNT; index += 1) {
            if (next.levels[index].xp <= next.levels[index - 1].xp) {
                throw new MasteryError(400,
                    `Mastery ${NUMERALS[index]} must need more XP than Mastery ${NUMERALS[index - 1]} (${next.levels[index - 1].xp.toLocaleString('en-US')}).`);
            }
        }
    }
    return next;
};

// Reads stored settings, falling back to the defaults for anything missing or broken.
const normalizeMasteryConfig = (stored) => {
    const defaults = clone(DEFAULT_MASTERY_CONFIG);
    if (!stored || typeof stored !== 'object') return defaults;
    const pickXp = (value, fallback) => (Number.isInteger(value) && value >= 0 && value <= MAX_AWARD_XP ? value : fallback);
    const config = {
        enabled: typeof stored.enabled === 'boolean' ? stored.enabled : defaults.enabled,
        winXp: pickXp(stored.winXp, defaults.winXp),
        lossXp: pickXp(stored.lossXp, defaults.lossXp),
        eligibleModes: Array.isArray(stored.eligibleModes)
            ? MODE_IDS.filter((mode) => stored.eligibleModes.includes(mode))
            : defaults.eligibleModes,
        levels: defaults.levels,
    };
    if (Array.isArray(stored.levels) && stored.levels.length === LEVEL_COUNT) {
        const levels = stored.levels.map((level, index) => ({
            name: typeof level?.name === 'string' && level.name.trim() ? level.name.trim().slice(0, LEVEL_NAME_LIMIT) : defaults.levels[index].name,
            xp: index === 0 ? 0 : Number(level?.xp),
        }));
        const increasing = levels.every((level, index) => index === 0
            || (Number.isInteger(level.xp) && level.xp > levels[index - 1].xp));
        if (increasing) config.levels = levels;
    }
    return config;
};

// ---------- level math (pure) ----------

// The mastery level (0-5) a cumulative XP total has reached.
const resolveMasteryLevel = (xp, levels = DEFAULT_MASTERY_CONFIG.levels) => {
    const total = toXp(xp);
    let level = 0;
    for (let index = 1; index < levels.length; index += 1) {
        if (total >= levels[index].xp) level = index;
    }
    return level;
};

const levelLabel = (level, levels) => `Mastery ${NUMERALS[level]} — ${levels[level]?.name || ''}`;

// Everything a screen needs to show one character's mastery: level, name, progress to the next
// milestone. At the top level, progress is full and the total keeps counting.
const describeMastery = (xp, levels = DEFAULT_MASTERY_CONFIG.levels) => {
    const total = toXp(xp);
    const level = resolveMasteryLevel(total, levels);
    const maxed = level >= levels.length - 1;
    const floor = levels[level].xp;
    const nextXp = maxed ? null : levels[level + 1].xp;
    const xpForLevel = maxed ? 0 : nextXp - floor;
    const xpIntoLevel = total - floor;
    return {
        xp: total,
        level,
        numeral: NUMERALS[level],
        name: levels[level].name,
        label: levelLabel(level, levels),
        maxed,
        floor,
        next: maxed ? null : { level: level + 1, numeral: NUMERALS[level + 1], name: levels[level + 1].name, xp: nextXp },
        xpIntoLevel,
        xpForLevel,
        xpToNext: maxed ? 0 : nextXp - total,
        progress: maxed ? 1 : Math.max(0, Math.min(1, xpIntoLevel / xpForLevel)),
    };
};

// The milestones passed going from one XP total to another, lowest first (several can be passed
// at once). Kept apart from awarding so future rewards can hook onto milestones alone.
const crossedMilestones = (previousXp, nextXp, levels = DEFAULT_MASTERY_CONFIG.levels) => {
    const before = resolveMasteryLevel(previousXp, levels);
    const after = resolveMasteryLevel(nextXp, levels);
    const reached = [];
    for (let level = before + 1; level <= after; level += 1) {
        reached.push({ level, numeral: NUMERALS[level], name: levels[level].name, label: levelLabel(level, levels) });
    }
    return reached;
};

// Whether an XP total has reached a given mastery level: the check future rewards should use.
const hasReachedMastery = (xp, level, levels = DEFAULT_MASTERY_CONFIG.levels) =>
    resolveMasteryLevel(xp, levels) >= Math.max(0, Math.floor(Number(level) || 0));

// ---------- match eligibility (pure) ----------

const isBotPlayer = (player) => Boolean(player?.isBot)
    || (typeof player?.username === 'string' && player.username.trim().toLowerCase().startsWith('__game_bot__'));

// Decides who earns Mastery XP from a finished match and for which characters. The characters come
// from the server's own record of each player's team, read against the match's roster, so nothing
// a client sends can change them. Returns { [username]: { eligible, reason, outcome, amount,
// characterIds } } for every human player.
const resolveMatchMasteryAwards = ({ match, winnerUsername = null, roster = [], config = DEFAULT_MASTERY_CONFIG } = {}) => {
    const players = Array.isArray(match?.players) ? match.players : [];
    const settings = normalizeMasteryConfig(config);
    const plan = {};
    const ineligibleReason = !settings.enabled ? 'disabled'
        : !match?.matchId ? 'invalid'
        : players.length < 2 ? 'invalid'
        : ['cancelled', 'invalidated', 'aborted'].includes(match.endReason) || match.invalidated === true ? 'invalidated'
        : !settings.eligibleModes.includes(match.mode || 'quick') ? 'mode'
        : null;

    players.forEach((player) => {
        const username = typeof player?.username === 'string' ? player.username : '';
        if (!username || isBotPlayer(player)) return;
        const outcome = winnerUsername ? (winnerUsername === username ? 'victory' : 'defeat') : 'draw';
        const entry = { eligible: false, reason: ineligibleReason, outcome, amount: 0, characterIds: [] };
        plan[username] = entry;
        if (ineligibleReason) return;
        // Leaving a match (surrendering) earns nothing; the opponent who stayed is paid as normal.
        if (match.surrenderedBy && match.surrenderedBy === username) {
            entry.reason = 'abandoned';
            return;
        }
        const characterIds = [...new Set((Array.isArray(player.team) ? player.team : [])
            .map((index) => roster[Number(index)]?.characterId)
            .filter((id) => typeof id === 'string' && id.trim())
            .map((id) => id.trim()))];
        if (!characterIds.length) {
            entry.reason = 'invalid';
            return;
        }
        // Only wins and losses are named in the rules; a draw (both teams fall together) pays as a loss.
        entry.amount = outcome === 'victory' ? settings.winXp : settings.lossXp;
        entry.characterIds = characterIds;
        entry.eligible = entry.amount > 0;
        entry.reason = entry.eligible ? null : 'zero';
    });
    return plan;
};

// ---------- storage ----------

const isDuplicateKeyError = (error) => error?.code === 11000;

const createMasteryService = ({
    getMasteryCollection = () => null,
    getAwardsCollection = () => null,
    getLogCollection = () => null,
    getAppState = () => null,
    now = () => new Date(),
    cacheMs = 60 * 1000,
} = {}) => {
    let cached = null;
    let cachedAt = 0;

    const ready = () => Boolean(getMasteryCollection());

    const ensureIndexes = async () => {
        const records = getMasteryCollection();
        const awards = getAwardsCollection();
        const log = getLogCollection();
        if (records) {
            await records.createIndex({ userId: 1, characterId: 1 }, { unique: true });
            await records.createIndex({ characterId: 1, xp: -1 });
        }
        if (awards) {
            await awards.createIndex({ matchId: 1, userId: 1 }, { unique: true });
            await awards.createIndex({ userId: 1, createdAt: -1 });
        }
        if (log) await log.createIndex({ userId: 1, at: -1 });
    };

    const loadConfig = async ({ fresh = false } = {}) => {
        if (!fresh && cached && now().getTime() - cachedAt < cacheMs) return clone(cached);
        const appState = getAppState();
        const stored = appState ? await appState.findOne({ key: MASTERY_CONFIG_KEY }) : null;
        cached = normalizeMasteryConfig(stored?.config);
        cachedAt = now().getTime();
        return clone(cached);
    };

    // Saving settings never touches anyone's XP. Award amounts apply to matches that end from now on;
    // thresholds re-level everyone from the XP they already have.
    const saveConfig = async (input, updatedBy = '') => {
        const appState = getAppState();
        if (!appState) throw new MasteryError(503, 'Settings storage is not available right now.');
        const config = validateMasteryConfig(input, await loadConfig({ fresh: true }));
        await appState.updateOne(
            { key: MASTERY_CONFIG_KEY },
            { $set: { key: MASTERY_CONFIG_KEY, config, updatedAt: now(), updatedBy: String(updatedBy || '') } },
            { upsert: true }
        );
        cached = config;
        cachedAt = now().getTime();
        return clone(config);
    };

    // characterId -> XP for one player, in a single query. Characters never played are absent (0 XP).
    const getXpByCharacter = async (userId) => {
        const records = getMasteryCollection();
        if (!records || !userId) return {};
        const rows = await records.find({ userId: String(userId) }, { projection: { _id: 0, characterId: 1, xp: 1 } }).toArray();
        return Object.fromEntries(rows.map((row) => [row.characterId, toXp(row.xp)]));
    };

    const getUserMastery = async (userId) => {
        const config = await loadConfig();
        const xpByCharacter = await getXpByCharacter(userId);
        return {
            config,
            characters: Object.entries(xpByCharacter).map(([characterId, xp]) => ({ characterId, ...describeMastery(xp, config.levels) })),
        };
    };

    const getCharacterMastery = async (userId, characterId) => {
        const config = await loadConfig();
        const records = getMasteryCollection();
        const row = records && userId && characterId
            ? await records.findOne({ userId: String(userId), characterId: String(characterId) })
            : null;
        return { characterId: String(characterId || ''), ...describeMastery(row?.xp || 0, config.levels) };
    };

    // Adds XP to one character for one match, at most once. The update only matches a record that
    // has not seen this match, and $inc is atomic, so concurrent awards from different matches both
    // land and a repeated award for the same match is refused. Returns { applied, xp }.
    const incrementForMatch = async (userId, characterId, amount, matchId) => {
        const records = getMasteryCollection();
        const stamp = now();
        for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
                const after = await records.findOneAndUpdate(
                    { userId, characterId, recentMatchIds: { $ne: matchId } },
                    {
                        $inc: { xp: amount },
                        $set: { updatedAt: stamp },
                        $setOnInsert: { createdAt: stamp },
                        $push: { recentMatchIds: { $each: [matchId], $slice: -RECENT_MATCH_MEMORY } },
                    },
                    { upsert: true, returnDocument: 'after' }
                );
                return { applied: true, xp: toXp(after?.xp) };
            } catch (error) {
                if (!isDuplicateKeyError(error)) throw error;
                // Either this match was already paid to this record, or another match created the
                // record at the same moment. Look, and try again only in the second case.
                const existing = await records.findOne({ userId, characterId });
                if (existing && Array.isArray(existing.recentMatchIds) && existing.recentMatchIds.includes(matchId)) {
                    return { applied: false, xp: toXp(existing.xp) };
                }
            }
        }
        throw new Error(`Could not record Mastery XP for ${characterId}.`);
    };

    // Pays Mastery XP for a finished match. Safe to call more than once for the same match: the
    // second call pays nothing and returns what the first call recorded. Returns
    // { [username]: result } for each player who was paid (results for the battle-end screen).
    const awardMatch = async ({ match, winnerUsername = null, roster = [], resolveUserIds }) => {
        const awards = getAwardsCollection();
        if (!ready() || !awards || !match?.matchId) return null;
        const config = await loadConfig();
        const plan = resolveMatchMasteryAwards({ match, winnerUsername, roster, config });
        const payable = Object.entries(plan).filter(([, entry]) => entry.eligible);
        if (!payable.length) return null;
        const userIds = await resolveUserIds(payable.map(([username]) => username));
        const results = {};
        const characterById = new Map((Array.isArray(roster) ? roster : [])
            .filter((character) => character?.characterId)
            .map((character) => [character.characterId, character]));
        const matchId = String(match.matchId);

        for (const [username, entry] of payable) {
            const userId = userIds?.[username] ? String(userIds[username]) : '';
            if (!userId) continue;
            const recorded = await awards.findOne({ matchId, userId });
            if (recorded) {
                results[username] = recorded.result || null;
                continue;
            }
            const characters = [];
            for (const characterId of entry.characterIds) {
                const { applied, xp } = await incrementForMatch(userId, characterId, entry.amount, matchId);
                const gained = applied ? entry.amount : 0;
                const previousXp = Math.max(0, xp - gained);
                const character = characterById.get(characterId) || {};
                characters.push({
                    characterId,
                    name: typeof character.name === 'string' ? character.name : characterId,
                    facePicture: typeof character.facePicture === 'string' ? character.facePicture : '',
                    gained,
                    previous: describeMastery(previousXp, config.levels),
                    current: describeMastery(xp, config.levels),
                    levelsReached: crossedMilestones(previousXp, xp, config.levels),
                });
            }
            const result = { outcome: entry.outcome, amount: entry.amount, characters };
            try {
                await awards.insertOne({
                    matchId,
                    userId,
                    username,
                    mode: match.mode || 'quick',
                    outcome: entry.outcome,
                    amount: entry.amount,
                    characterIds: entry.characterIds,
                    result,
                    createdAt: now(),
                });
                results[username] = result;
            } catch (error) {
                if (!isDuplicateKeyError(error)) throw error;
                // Another call for this match finished first; show what it recorded.
                const first = await awards.findOne({ matchId, userId });
                results[username] = first?.result || result;
            }
        }
        return Object.keys(results).length ? results : null;
    };

    // ACP: change one character's XP. action 'add' adds (or with a negative amount, removes) XP;
    // 'set' sets an exact total; 'reset' sets 0. A reason is required and every change is logged.
    const adjust = async ({ userId, username = '', characterId, action, amount, reason, by }) => {
        const records = getMasteryCollection();
        const log = getLogCollection();
        if (!records) throw new MasteryError(503, 'Mastery storage is not available right now.');
        const note = typeof reason === 'string' ? reason.trim().replace(/\s+/g, ' ') : '';
        if (note.length < REASON_MIN) throw new MasteryError(400, 'Write a short reason for this change.');
        if (note.length > REASON_LIMIT) throw new MasteryError(400, `Keep the reason under ${REASON_LIMIT} characters.`);
        const id = String(userId || '');
        const character = String(characterId || '').trim();
        if (!id || !character) throw new MasteryError(400, 'Choose a player and a character.');
        const stamp = now();
        let before = 0;
        let after = 0;

        if (action === 'add') {
            const change = readWholeNumber(amount, 'The XP change', -MAX_ADJUSTMENT_XP, MAX_ADJUSTMENT_XP);
            if (change === 0) throw new MasteryError(400, 'Enter how much XP to add or remove.');
            if (change < 0) {
                const updated = await records.findOneAndUpdate(
                    { userId: id, characterId: character, xp: { $gte: -change } },
                    { $inc: { xp: change }, $set: { updatedAt: stamp } },
                    { returnDocument: 'after' }
                );
                if (!updated) {
                    const current = await records.findOne({ userId: id, characterId: character });
                    throw new MasteryError(409, `This character only has ${toXp(current?.xp).toLocaleString('en-US')} Mastery XP to remove.`);
                }
                after = toXp(updated.xp);
            } else {
                const updated = await records.findOneAndUpdate(
                    { userId: id, characterId: character },
                    { $inc: { xp: change }, $set: { updatedAt: stamp }, $setOnInsert: { createdAt: stamp, recentMatchIds: [] } },
                    { upsert: true, returnDocument: 'after' }
                );
                after = toXp(updated?.xp);
            }
            before = after - change;
        } else if (action === 'set' || action === 'reset') {
            const total = action === 'reset' ? 0 : readWholeNumber(amount, 'The new XP total', 0, MAX_THRESHOLD_XP);
            const previous = await records.findOneAndUpdate(
                { userId: id, characterId: character },
                { $set: { xp: total, updatedAt: stamp }, $setOnInsert: { createdAt: stamp, recentMatchIds: [] } },
                { upsert: true, returnDocument: 'before' }
            );
            before = toXp(previous?.xp);
            after = total;
        } else {
            throw new MasteryError(400, 'Choose add, set or reset.');
        }

        const entry = {
            at: stamp, userId: id, username: String(username || ''), characterId: character,
            action, before, after, change: after - before, reason: note, by: String(by || ''),
        };
        if (log) await log.insertOne({ ...entry });
        return entry;
    };

    const listLog = async (userId, limit = 30) => {
        const log = getLogCollection();
        if (!log || !userId) return [];
        return log.find({ userId: String(userId) }, { projection: { _id: 0 } })
            .sort({ at: -1 }).limit(limit).toArray();
    };

    return {
        ensureIndexes, loadConfig, saveConfig, getXpByCharacter, getUserMastery,
        getCharacterMastery, awardMatch, adjust, listLog, ready,
    };
};

module.exports = {
    MASTERY_CONFIG_KEY,
    MASTERY_MODES,
    DEFAULT_MASTERY_CONFIG,
    NUMERALS,
    MasteryError,
    validateMasteryConfig,
    normalizeMasteryConfig,
    resolveMasteryLevel,
    describeMastery,
    crossedMilestones,
    hasReachedMastery,
    resolveMatchMasteryAwards,
    createMasteryService,
};
