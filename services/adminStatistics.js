// Numbers for the ACP Statistics page: accounts, activity, battles, supporters and characters.
const DAY_MS = 24 * 60 * 60 * 1000;
const PVP_MODES = ['quick', 'ladder', 'private', 'war'];
const CHARACTER_MODES = ['ladder', 'quick', 'private', 'war', 'all'];
const PERIODS = ['reset', '7', '30', '90', 'all'];
const SUPPORTER_TIERS = ['genin', 'chunin', 'jonin', 'sannin', 'kage'];
const MODE_LABELS = { quick: 'Quick', ladder: 'Ladder', private: 'Private', war: 'Clan war', tower: 'Tower' };

const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

// The last `days` calendar days (UTC), oldest first, each with a zero count.
const emptyDays = (days, now) => {
    const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return Array.from({ length: days }, (_, index) => ({ date: dayKey(end - (days - 1 - index) * DAY_MS), count: 0 }));
};

const fillDays = (days, rows) => {
    const counts = new Map(rows.map((row) => [row._id, row.count]));
    return days.map((day) => ({ date: day.date, count: counts.get(day.date) || 0 }));
};

// createdAt has been stored as a Date and, on old accounts, as a string; read both.
const asDate = (field) => ({ $convert: { input: field, to: 'date', onError: null, onNull: null } });

async function countBy(collection, match, dateField, since) {
    const rows = await collection.aggregate([
        { $match: match },
        { $project: { at: asDate(dateField) } },
        { $match: { at: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$at' } }, count: { $sum: 1 } } },
    ]).toArray();
    return rows;
}

const sumRows = (rows, sinceKey) => rows.filter((row) => row._id >= sinceKey).reduce((sum, row) => sum + row.count, 0);

function createAdminStatistics({ getUsers, getMatches, getAppState, getRoster, presence, describeWhere, now = () => new Date() }) {
    async function overview() {
        const users = getUsers();
        const matches = getMatches();
        const at = now();
        const since30 = new Date(at.getTime() - 30 * DAY_MS);
        const day30 = emptyDays(30, at);
        const keyFor = (days) => dayKey(at.getTime() - (days - 1) * DAY_MS);

        const [totalAccounts, accountRows, active24h, active7d, supporterRows, economyRows, battleRows, modeRows, lengthRows] = await Promise.all([
            users.countDocuments({}),
            countBy(users, {}, '$createdAt', since30),
            users.countDocuments({ 'profile.activity.lastOnlineAt': { $gte: new Date(at.getTime() - DAY_MS) } }),
            users.countDocuments({ 'profile.activity.lastOnlineAt': { $gte: new Date(at.getTime() - 7 * DAY_MS) } }),
            users.aggregate([
                { $match: { 'supporter.tier': { $in: SUPPORTER_TIERS } } },
                { $group: { _id: '$supporter.tier', count: { $sum: 1 } } },
            ]).toArray(),
            users.aggregate([
                { $group: {
                    _id: null,
                    blood: { $sum: { $ifNull: ['$profile.blood', 0] } },
                    skins: { $sum: { $size: { $ifNull: ['$profile.inventory.skins', []] } } },
                    ryo: { $sum: { $ifNull: ['$profile.ryo', 0] } },
                } },
            ]).toArray(),
            countBy(matches, { status: 'ended', mode: { $in: PVP_MODES } }, '$endedAt', since30),
            matches.aggregate([
                { $match: { status: 'ended', endedAt: { $gte: since30 }, mode: { $in: [...PVP_MODES, 'tower'] } } },
                { $group: {
                    _id: '$mode',
                    count: { $sum: 1 },
                    vsBot: { $sum: { $cond: [{ $gt: [{ $size: { $filter: { input: { $ifNull: ['$players', []] }, cond: { $eq: ['$$this.isBot', true] } } } }, 0] }, 1, 0] } },
                    surrendered: { $sum: { $cond: [{ $eq: ['$endReason', 'surrender'] }, 1, 0] } },
                } },
            ]).toArray(),
            matches.aggregate([
                { $match: { status: 'ended', endedAt: { $gte: since30 }, mode: { $in: ['quick', 'ladder'] } } },
                { $project: { length: { $subtract: [asDate('$endedAt'), asDate('$createdAt')] } } },
                { $match: { length: { $gt: 0, $lt: 3 * 60 * 60 * 1000 } } },
                { $group: { _id: null, average: { $avg: '$length' }, count: { $sum: 1 } } },
            ]).toArray(),
        ]);

        const online = await onlineList();
        const supporters = Object.fromEntries(SUPPORTER_TIERS.map((tier) => [tier, 0]));
        supporterRows.forEach((row) => { if (row._id in supporters) supporters[row._id] = row.count; });
        const economy = economyRows[0] || {};
        const battlesByMode = modeRows
            .map((row) => ({ mode: row._id, label: MODE_LABELS[row._id] || row._id, count: row.count, vsBot: row.vsBot, surrendered: row.surrendered }))
            .sort((a, b) => b.count - a.count);
        const pvpTotal30 = battlesByMode.filter((row) => PVP_MODES.includes(row.mode)).reduce((sum, row) => sum + row.count, 0);
        const surrendered30 = battlesByMode.filter((row) => PVP_MODES.includes(row.mode)).reduce((sum, row) => sum + row.surrendered, 0);

        return {
            generatedAt: at.toISOString(),
            onlineWindowMinutes: Math.round((presence?.windowMs || 0) / 60000),
            accounts: {
                total: totalAccounts,
                new24h: sumRows(accountRows, keyFor(1)),
                new7d: sumRows(accountRows, keyFor(7)),
                new30d: sumRows(accountRows, keyFor(30)),
                perDay: fillDays(day30, accountRows),
            },
            activity: {
                online: online.length,
                // The live list also counts people the database hasn't heard from yet today.
                active24h: Math.max(active24h, online.length),
                active7d: Math.max(active7d, online.length),
            },
            battles: {
                today: sumRows(battleRows, keyFor(1)),
                last7d: sumRows(battleRows, keyFor(7)),
                last30d: pvpTotal30,
                perDay: fillDays(day30, battleRows),
                byMode: battlesByMode,
                averageLengthMinutes: lengthRows[0] ? Math.round((lengthRows[0].average / 60000) * 10) / 10 : null,
                surrenderShare: pvpTotal30 ? Math.round((surrendered30 / pvpTotal30) * 1000) / 10 : null,
            },
            supporters: {
                total: Object.values(supporters).reduce((sum, count) => sum + count, 0),
                byTier: SUPPORTER_TIERS.map((tier) => ({ tier, count: supporters[tier] })),
                bloodHeld: Math.max(0, Number(economy.blood) || 0),
                skinsOwned: Math.max(0, Number(economy.skins) || 0),
            },
            ryoHeld: Math.max(0, Number(economy.ryo) || 0),
            online,
        };
    }

    // Everyone the server heard from inside the presence window, with who they are and where.
    async function onlineList() {
        const entries = presence ? presence.list() : [];
        if (!entries.length) return [];
        const docs = await getUsers()
            .find({ username: { $in: entries.map((entry) => entry.username) } }, { projection: {
                username: 1, role: 1, 'supporter.tier': 1, createdAt: 1,
                'profile.avatarUrl': 1, 'profile.ladder.level': 1, 'profile.ladder.experiencePoints': 1,
                'profile.ladder.rank': 1, 'profile.clan.name': 1, 'profile.clan.abbreviation': 1,
            } })
            .toArray();
        const byName = new Map(docs.map((doc) => [String(doc.username).toLowerCase(), doc]));
        return entries.map((entry) => {
            const doc = byName.get(entry.username.toLowerCase()) || {};
            const where = (typeof describeWhere === 'function' && describeWhere(entry.username)) || null;
            return {
                username: doc.username || entry.username,
                role: doc.role || 'player',
                supporterTier: SUPPORTER_TIERS.includes(doc.supporter?.tier) ? doc.supporter.tier : '',
                avatarUrl: doc.profile?.avatarUrl || '',
                level: Number(doc.profile?.ladder?.level) || 1,
                rank: doc.profile?.ladder?.rank || '',
                clan: doc.profile?.clan?.abbreviation || doc.profile?.clan?.name || '',
                where: where ? where.label : entry.label,
                activity: where ? where.kind : entry.page === 'selection.html' ? 'menu' : entry.page === 'tower.html' ? 'tower' : 'website',
                detail: where?.detail || '',
                onlineSince: new Date(entry.since).toISOString(),
                lastSeenAt: new Date(entry.lastSeenAt).toISOString(),
            };
        });
    }

    async function characters({ mode = 'ladder', period = 'reset', includeBots = false } = {}) {
        const safeMode = CHARACTER_MODES.includes(mode) ? mode : 'ladder';
        const safePeriod = PERIODS.includes(period) ? period : 'reset';
        const at = now();
        let since = null;
        let resetAt = null;
        const state = await getAppState()?.findOne({ key: 'winrates' }).catch(() => null);
        if (state?.resetAt && !Number.isNaN(new Date(state.resetAt).getTime())) resetAt = new Date(state.resetAt);
        if (safePeriod === 'reset') since = resetAt;
        else if (safePeriod !== 'all') since = new Date(at.getTime() - Number(safePeriod) * DAY_MS);

        const roster = getRoster() || [];
        const rows = roster.map((character, index) => ({
            index,
            characterId: character?.characterId || '',
            name: character?.name || `Character ${index + 1}`,
            facePicture: character?.facePicture || '',
            retired: character?.retired === true,
            picks: 0,
            wins: 0,
            losses: 0,
        }));
        const matches = await getMatches().find({
            status: 'ended',
            mode: safeMode === 'all' ? { $in: PVP_MODES } : safeMode,
            players: { $exists: true, $ne: [] },
            ...(since ? { endedAt: { $gte: since } } : {}),
        }, { projection: { winner: 1, 'players.username': 1, 'players.team': 1, 'players.isBot': 1 } }).toArray();

        let battles = 0;
        let teams = 0;
        matches.forEach((match) => {
            const players = Array.isArray(match.players) ? match.players : [];
            const hasBot = players.some((player) => player?.isBot);
            if (hasBot && !includeBots) return;
            battles += 1;
            const winner = typeof match.winner === 'string' ? match.winner : '';
            players.forEach((player) => {
                // A bot's team is never a player's pick.
                if (!player || player.isBot) return;
                teams += 1;
                const won = Boolean(winner) && player.username === winner;
                const lost = Boolean(winner) && !won;
                (Array.isArray(player.team) ? player.team : []).forEach((slot) => {
                    const index = Number(slot?.rosterIndex ?? slot);
                    const row = Number.isInteger(index) ? rows[index] : null;
                    if (!row) return;
                    row.picks += 1;
                    if (won) row.wins += 1;
                    if (lost) row.losses += 1;
                });
            });
        });

        return {
            mode: safeMode,
            period: safePeriod,
            includeBots: Boolean(includeBots),
            since: since ? since.toISOString() : null,
            resetAt: resetAt ? resetAt.toISOString() : null,
            battles,
            teams,
            characters: rows
                .filter((row) => !row.retired || row.picks > 0)
                .map((row) => ({
                    ...row,
                    winRate: row.wins + row.losses ? Math.round((row.wins / (row.wins + row.losses)) * 1000) / 10 : null,
                    pickRate: teams ? Math.round((row.picks / teams) * 1000) / 10 : 0,
                })),
        };
    }

    return { overview, onlineList, characters };
}

module.exports = { createAdminStatistics, CHARACTER_MODES, PERIODS, PVP_MODES };
