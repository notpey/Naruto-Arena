const test = require('node:test');
const assert = require('node:assert/strict');
const { filterMissionsForViewer } = require('../server.js');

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
