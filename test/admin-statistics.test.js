const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createPresenceTracker, pageFromUrl } = require('../services/presence');
const { createAdminStatistics } = require('../services/adminStatistics');

test('presence: players count as online inside the window and name the page they are on', () => {
    let clock = 1_000_000;
    const presence = createPresenceTracker({ windowMs: 3 * 60 * 1000, now: () => clock });
    presence.touch('Tenten', { referer: 'https://naruto-arena.example/selection.html' });
    presence.touch('Kiba', { path: '/api/tower/run' });
    presence.touch('Neji', { referer: 'https://naruto-arena.example/leaderboards.html', label: 'Naruto-Arena — Ladders page' });
    assert.deepEqual(presence.list().map((entry) => [entry.username, entry.label]), [
        ['Kiba', 'The Tower'], ['Neji', 'Ladders'], ['Tenten', 'Game menu'],
    ]);
    assert.equal(presence.isOnline('tenten'), true, 'names match without case');
    clock += 4 * 60 * 1000;
    presence.touch('Kiba', {});
    assert.deepEqual(presence.list().map((entry) => entry.username), ['Kiba']);
    assert.equal(presence.list()[0].label, 'The Tower', 'a request without a page keeps the last known page');
    assert.equal(presence.isOnline('Tenten'), false);
    assert.equal(pageFromUrl('https://x.example/news').page, 'news.html');
    assert.equal(pageFromUrl('%%'), null, 'a malformed address is ignored');
});

function collection(docs) {
    return {
        find(query) {
            const rows = docs.filter((doc) => {
                if (query.status && doc.status !== query.status) return false;
                if (typeof query.mode === 'string' && doc.mode !== query.mode) return false;
                if (query.mode?.$in && !query.mode.$in.includes(doc.mode)) return false;
                if (query.endedAt?.$gte && !(doc.endedAt >= query.endedAt.$gte)) return false;
                if (query.username?.$in && !query.username.$in.includes(doc.username)) return false;
                return true;
            });
            return { toArray: async () => rows };
        },
    };
}

test('character statistics count picks, wins and losses per mode and leave Game Bot teams out', async () => {
    const roster = [{ characterId: 'naruto', name: 'Naruto' }, { characterId: 'sasuke', name: 'Sasuke' },
        { characterId: 'sakura', name: 'Sakura' }, { characterId: 'kakashi', name: 'Kakashi', retired: true }];
    const ended = new Date();
    const matches = [
        { mode: 'ladder', status: 'ended', endedAt: ended, winner: 'a', players: [{ username: 'a', team: [0, 1, 2] }, { username: 'b', team: [1, 2, 3] }] },
        { mode: 'ladder', status: 'ended', endedAt: ended, winner: 'b', players: [{ username: 'a', team: [0, 1, 2] }, { username: 'b', team: [{ rosterIndex: 0 }, 1, 2] }] },
        { mode: 'quick', status: 'ended', endedAt: ended, winner: 'a', players: [{ username: 'a', team: [0, 1, 2] }, { username: '__game_bot__:x', isBot: true, team: [0, 1, 2] }] },
    ];
    const stats = createAdminStatistics({
        getUsers: () => collection([]),
        getMatches: () => collection(matches),
        getAppState: () => ({ findOne: async () => null }),
        getRoster: () => roster,
    });
    const ladder = await stats.characters({ mode: 'ladder', period: 'all' });
    assert.equal(ladder.battles, 2);
    assert.equal(ladder.teams, 4);
    const naruto = ladder.characters.find((row) => row.characterId === 'naruto');
    assert.deepEqual([naruto.picks, naruto.wins, naruto.losses, naruto.winRate, naruto.pickRate], [3, 2, 1, 66.7, 75]);
    const kakashi = ladder.characters.find((row) => row.characterId === 'kakashi');
    assert.equal(kakashi.retired, true, 'a retired character that was played still shows');

    const quick = await stats.characters({ mode: 'quick', period: 'all' });
    assert.equal(quick.battles, 0, 'games against the Game Bot are left out by default');
    const withBots = await stats.characters({ mode: 'quick', period: 'all', includeBots: true });
    assert.equal(withBots.battles, 1);
    assert.equal(withBots.teams, 1, "the bot's team is never counted as a pick");
    assert.equal(withBots.characters.find((row) => row.characterId === 'naruto').wins, 1);

    const fallback = await stats.characters({ mode: 'nonsense', period: 'forever' });
    assert.deepEqual([fallback.mode, fallback.period], ['ladder', 'reset']);
});

test('the online list joins who is online with their account and what they are doing', async () => {
    const presence = createPresenceTracker();
    presence.touch('Tenten', { referer: '/selection.html' });
    presence.touch('Kiba', { referer: '/selection.html' });
    const users = [
        { username: 'Tenten', role: 'player', supporter: { tier: 'kage' }, profile: { ladder: { level: 12, rank: 'Chunin' }, clan: { abbreviation: 'LEAF' } } },
        { username: 'Kiba', role: 'moderator', profile: { ladder: { level: 3 } } },
    ];
    const stats = createAdminStatistics({
        getUsers: () => collection(users),
        getMatches: () => collection([]),
        getAppState: () => null,
        getRoster: () => [],
        presence,
        describeWhere: (name) => (name === 'Kiba' ? { kind: 'battle', label: 'Ladder battle', detail: 'vs Neji' } : null),
    });
    const online = await stats.onlineList();
    const tenten = online.find((row) => row.username === 'Tenten');
    const kiba = online.find((row) => row.username === 'Kiba');
    assert.deepEqual([tenten.where, tenten.activity, tenten.supporterTier, tenten.level, tenten.clan], ['Game menu', 'menu', 'kage', 12, 'LEAF']);
    assert.deepEqual([kiba.where, kiba.activity, kiba.detail, kiba.role], ['Ladder battle', 'battle', 'vs Neji', 'moderator']);
});

test('activity check-ins write only the activity fields, so they can never undo a purchase', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const block = (start) => source.slice(source.indexOf(start), source.indexOf('\napp.', source.indexOf(start) + 1));
    for (const route of ["app.get('/api/me'", "app.post('/api/activity'"]) {
        const body = block(route);
        assert.ok(body.includes("'profile.activity.lastOnlineAt'"), `${route} sets the activity time`);
        assert.ok(!/\$set:\s*{\s*profile:/.test(body), `${route} no longer replaces the whole profile`);
    }
});
