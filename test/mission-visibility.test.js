const test = require('node:test');
const assert = require('node:assert/strict');
const server = require('../server.js');
const { filterMissionsForViewer, getMissionUnlockState } = server;

const missions = [
    { missionId: 'no-reward', title: 'Ryo only' },
    { missionId: 'released', reward_character: 'uzumaki-naruto' },
    { missionId: 'god-of-the-shinobi', reward_character: 'sandaime-hokage' },
    { missionId: 'the-resurrection-of-the-first', reward_characters: ['shodai-hokage'] },
    { missionId: 'not-on-the-roster', reward_character: 'not-a-real-character' },
];
const policies = {
    'sandaime-hokage': { player: { visibility: 'hidden', unlock: 'inherit' } },
    'shodai-hokage': { player: { visibility: 'early_access', unlock: 'inherit' } },
};
const visibleTo = (user) => filterMissionsForViewer({ missions, user, profile: {}, policies })
    .map((mission) => mission.missionId);

test('players and visitors only see missions for characters they can see', () => {
    assert.deepEqual(visibleTo(null), ['no-reward', 'released']);
    assert.deepEqual(visibleTo({ role: 'player' }), ['no-reward', 'released']);
    assert.deepEqual(visibleTo({ role: 'player', supporter: { tier: 'chunin' } }), ['no-reward', 'released']);
});

test('early access supporters see early access missions; staff see hidden ones too', () => {
    assert.deepEqual(visibleTo({ role: 'player', supporter: { tier: 'jonin' } }),
        ['no-reward', 'released', 'the-resurrection-of-the-first']);
    for (const role of ['admin', 'global_moderator', 'moderator']) {
        assert.deepEqual(visibleTo({ role }),
            ['no-reward', 'released', 'god-of-the-shinobi', 'the-resurrection-of-the-first']);
    }
});

test('a mission whose reward character is not on the roster is never listed', () => {
    assert.ok(!visibleTo({ role: 'admin' }).includes('not-on-the-roster'));
});

test('a mission hidden in the Mission Editor is listed for staff only', () => {
    const list = [
        { missionId: 'shown', title: 'Shown' },
        { missionId: 'secret', title: 'Secret', hidden: true },
    ];
    const ids = (user) => filterMissionsForViewer({ missions: list, user, profile: {}, policies: {} })
        .map((mission) => mission.missionId);
    assert.deepEqual(ids(null), ['shown']);
    assert.deepEqual(ids({ role: 'player', supporter: { tier: 'kage' } }), ['shown']);
    for (const role of ['admin', 'global_moderator', 'moderator']) {
        assert.deepEqual(ids({ role }), ['shown', 'secret']);
    }
});

// A mission for a character not yet released to a player must not move for them after a battle,
// or they could finish it (and unlock the character) before release.
test('battles only progress missions whose reward character is released to the player', async () => {
    const [rinIndex, kakashiIndex, obitoIndex] = server.resolveRosterIndicesForCharacterIds([
        'nohara-rin', 'young-kakashi', 'uchiha-obito',
    ]);
    assert.ok([rinIndex, kakashiIndex, obitoIndex].every((value) => value >= 0));
    // The Yellow Flash rewards Minato; its first goal is a win with Rin.
    const yellowFlashProgress = async ({ visibility, role = 'player', supporter }) => {
        server.__setTestAppStateCollection({
            async findOne(query) {
                if (query.key !== 'character_rank_access') return null;
                const policies = visibility
                    ? { 'namikaze-minato': { player: { visibility, unlock: 'inherit' } } }
                    : {};
                return { key: query.key, version: 99, policies };
            },
            async updateOne() { return { matchedCount: 1 }; },
        });
        const user = {
            _id: 'u1', username: 'hero', role, ...(supporter ? { supporter } : {}),
            createdAt: new Date('2026-01-01'),
            profile: { ladder: { level: 30, experiencePoints: 40000 } },
        };
        const updates = [];
        server.__setTestUsersCollection({
            find: () => ({ toArray: async () => [user] }),
            updateOne: async (_filter, update) => { updates.push(update); },
        });
        await server.applyMissionProgressForUsers({
            mode: 'quick',
            players: [
                { username: 'hero', team: [rinIndex, kakashiIndex, obitoIndex] },
                { username: '__game_bot__:x', isBot: true, team: [0, 1, 2] },
            ],
        }, 'hero', new Date());
        const progress = updates.at(-1)?.$set?.profile?.missions?.progressByMissionId?.['the-yellow-flash'];
        return progress?.goalProgressByIndex?.[0]?.count ?? 0;
    };
    try {
        assert.equal(await yellowFlashProgress({}), 1, 'released character: progress counts');
        assert.equal(await yellowFlashProgress({ visibility: 'hidden' }), 0, 'hidden character: no progress');
        assert.equal(await yellowFlashProgress({ visibility: 'early_access' }), 0,
            'early access, ordinary member: no progress');
        assert.equal(await yellowFlashProgress({ visibility: 'early_access', supporter: { tier: 'chunin' } }), 0,
            'early access, tier below Jonin: no progress');
        assert.equal(await yellowFlashProgress({ visibility: 'early_access', supporter: { tier: 'jonin' } }), 1,
            'early access, Jonin supporter: progress counts');
        assert.equal(await yellowFlashProgress({ visibility: 'hidden', role: 'admin' }), 1,
            'staff test hidden characters');
    } finally {
        server.__setTestUsersCollection(undefined);
        server.__setTestAppStateCollection(null);
    }
});

test('a mission is locked until the player reaches its level and finishes the missions it requires', () => {
    const catalog = [
        { missionId: 'god-of-the-shinobi', title: 'The God of the Shinobi', reward_character: 'sandaime-hokage' },
        { missionId: 'the-resurrection-of-the-first', title: 'The Resurrection of the First',
            level_requirement: 26, required_mission_ids: ['god-of-the-shinobi', 'retired-mission'] },
    ];
    const first = catalog[1];
    const state = (progressByMissionId = {}, unlockedCharacterIds = []) => ({ progressByMissionId, unlockedCharacterIds });

    const fresh = getMissionUnlockState(catalog, state(), 10, first);
    assert.deepEqual(fresh, { locked: true, levelRequired: 26, levelMet: false,
        requiredMissions: [{ missionId: 'god-of-the-shinobi', title: 'The God of the Shinobi', done: false }] },
        'a required mission no longer in the catalog holds nothing back');

    assert.equal(getMissionUnlockState(catalog, state(), 30, first).locked, true, 'level alone is not enough');
    const done = state({ 'god-of-the-shinobi': { completedAt: '2026-11-01T00:00:00.000Z' } });
    assert.equal(getMissionUnlockState(catalog, done, 30, first).locked, false);
    assert.equal(getMissionUnlockState(catalog, done, 25, first).locked, true, 'the level still counts');
    // Owning the required mission's reward counts as having finished it, as it does after battles.
    assert.equal(getMissionUnlockState(catalog, state({}, ['sandaime-hokage']), 30, first).locked, false);
    // A finished mission is never shown as locked.
    const finished = state({ 'the-resurrection-of-the-first': { completedAt: '2026-11-02T00:00:00.000Z' } });
    assert.equal(getMissionUnlockState(catalog, finished, 1, first).locked, false);
});
