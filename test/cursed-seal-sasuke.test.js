// Cursed Seal Sasuke's Void Sharingan counters the marked enemy's first harmful non-Strategic skill
// used on Sasuke (status setting triggerOnlyOnSkillTargetingSource). Skills on his allies go through.
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const { sandbox, character } = require('./helpers/sandbox');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');

const VOID = 'cursed-seal-sasuke-void-sharingan';
const byId = (id) => live.find((entry) => entry.characterId === id);
const attacker = character('test-attacker', [
    { id: 'hit-one', classes: ['Physical', 'Instant'], effects: [{ type: 'damage', amount: 10, scope: 'target' }] },
    { id: 'hit-all', target: 'all-enemy', classes: ['Physical', 'Instant'], effects: [{ type: 'damage', amount: 10, scope: 'all-enemy' }] },
]);
const setup = () => {
    const s = sandbox([...live, attacker], { p1: ['cursed-seal-sasuke', 'haruno-sakura', 'uchiha-sasuke'], p2: ['test-attacker', 'rock-lee', 'aburame-shino'] });
    s.cast('p1', 0, VOID, ['p2', 0]).endTurn('p1');
    return s;
};
const discounted = (s) => Boolean(s.status('p1', 0, 'cursed_seal_sasuke_chidori_discount'));

test('Void Sharingan: a skill on Sasuke is countered and discounts Revenge Chidori', () => {
    const s = setup().cast('p2', 0, 'hit-one', ['p1', 0]);
    assert.equal(s.hp('p1', 0), 100);
    assert.equal(discounted(s), true);
    assert.equal(s.status('p2', 0, 'cursed_seal_sasuke_void_sharingan'), null);
});

test('Void Sharingan: a skill on one of his allies goes through and the counter stays', () => {
    const s = setup().cast('p2', 0, 'hit-one', ['p1', 2]);
    assert.equal(s.hp('p1', 2), 90);
    assert.equal(discounted(s), false);
    assert.ok(s.status('p2', 0, 'cursed_seal_sasuke_void_sharingan'));
    s.cast('p2', 0, 'hit-one', ['p1', 0]);
    assert.equal(s.hp('p1', 0), 100);
});

test('Void Sharingan: a skill on all enemies includes Sasuke, so it is countered', () => {
    const s = setup().cast('p2', 0, 'hit-all');
    assert.deepEqual([0, 1, 2].map((slot) => s.hp('p1', slot)), [100, 100, 100]);
    assert.equal(discounted(s), true);
});

test('Cursed Seal Sasuke passes the editor checks', () => {
    assert.deepEqual(checkCharacter(byId('cursed-seal-sasuke'), { catalog: getBuilderCatalog(live), roster: live }), []);
});

test('deploy migration: Void Sharingan only counters skills on Sasuke, nothing else changes', async () => {
    const server = require('../server.js');
    const asLive = structuredClone(byId('cursed-seal-sasuke'));
    const status = asLive.skills.find((skill) => skill.id === VOID).effects[0];
    delete status.metadata.triggerOnlyOnSkillTargetingSource;
    status.metadata.tooltipText = 'The first harmful non-Strategic skill this character uses is countered, and Revenge Chidori costs Sasuke 1 less random chakra for 1 turn.';
    asLive.skills[0].skilldescription = 'Edited in the ACP.';
    const store = new Map([
        ['characters', { key: 'characters', characters: [asLive] }],
        ['character_migrations', { key: 'character_migrations', completed: {} }],
    ]);
    server.__setTestAppStateCollection({
        findOne: async ({ key }) => store.get(key) || null,
        updateOne: async ({ key }, update) => { store.set(key, { ...(store.get(key) || {}), ...(update.$set || {}) }); },
    });
    try {
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'cursed-seal-sasuke');
        const expected = structuredClone(byId('cursed-seal-sasuke'));
        expected.skills[0].skilldescription = 'Edited in the ACP.';
        assert.deepEqual(loaded.skills, expected.skills);
        assert.ok(store.get('character_migrations')['completed.cursed-seal-sasuke-void-sharingan-target-2026-12-05']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});
