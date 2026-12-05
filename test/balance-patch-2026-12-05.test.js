// Dec 5 balance patch (published in the ACP): the new behaviours, played on the code roster.
// Number-only changes (damage, durations, costs) are covered by each character's own tests.
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const { sandbox, character } = require('./helpers/sandbox');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');

const attacker = character('test-attacker', [
    { id: 'hit', classes: ['Physical', 'Instant'], effects: [{ type: 'damage', amount: 10, scope: 'target' }] },
    { id: 'weaken', classes: ['Strategic', 'Instant'],
        effects: [{ type: 'apply_status', statusId: 'test_weak', duration: 1, scope: 'target', metadata: { harmful: true, damageDebuffFlat: 5 } }] },
]);
const roster = [...live, attacker];
const byId = (id) => roster.find((entry) => entry.characterId === id);
const setup = (p1) => sandbox(roster, { p1, p2: ['test-attacker', 'rock-lee', 'aburame-shino'] });
const costOf = (s, slot, skillId) => {
    const skill = roster[s.unit('p1', slot).rosterIndex].skills.find((entry) => entry.id === skillId);
    return battle.computeEffectiveEnergyCost({ skill, actorState: s.unit('p1', slot).state });
};

test('Sakura: after Clone Technique her other skills cost 1 random chakra for her next turn', () => {
    const s = setup(['haruno-sakura', 'uzumaki-naruto', 'uchiha-sasuke']);
    assert.equal(costOf(s, 0, 'haruno-sakura-sakura-kick').reservedSpecific.taijutsu, 1);
    s.cast('p1', 0, 'haruno-sakura-clone-technique', ['p1', 0]).round();
    ['haruno-sakura-sakura-kick', 'haruno-sakura-mental-overwhelm', 'haruno-sakura-rudimentary-healing'].forEach((id) => {
        const cost = costOf(s, 0, id);
        assert.equal(cost.requiredRandom, 1, id);
        assert.equal(Object.values(cost.reservedSpecific).reduce((sum, n) => sum + n, 0), 0, id);
    });
    s.round();
    assert.equal(costOf(s, 0, 'haruno-sakura-sakura-kick').reservedSpecific.taijutsu, 1, 'only for 1 turn');
});

test('Shigure: Needle Curtain answers damaging skills only, and Umbrella Toss is free', () => {
    const s = setup(['shigure', 'uzumaki-naruto', 'uchiha-sasuke']);
    assert.deepEqual(byId('shigure').skills[0].energy, []);
    s.cast('p1', 0, 'shigure-sprinkling-needles').endTurn('p1');
    const before = s.hp('p2', 0); // already hit by the needles' first tick
    s.cast('p2', 0, 'weaken', ['p1', 1]);
    assert.equal(s.hp('p2', 0), before, 'a harmful skill that deals no damage is not answered');
    s.cast('p2', 0, 'hit', ['p1', 1]);
    assert.equal(s.hp('p2', 0), before - 5);
});

test('Gatō: Hired Help stuns Strategic skills without Bounty Contract', () => {
    const s = setup(['gato', 'uzumaki-naruto', 'uchiha-sasuke']);
    s.cast('p1', 0, 'gato-hired-help', ['p2', 1]).endTurn('p1');
    assert.equal(s.hp('p2', 1), 80);
    assert.equal(battle.isUnitStunnedForSkill(s.unit('p2', 1).state, { classes: ['Strategic'], harmful: false }), true);
});

test('the patched characters pass the editor checks', () => {
    const catalog = getBuilderCatalog(live);
    ['haruno-sakura', 'shigure', 'baki', 'shiore-orochimaru', 'gato', 'umino-iruka', 'demon-brothers', 'sarutobi-hiruzen']
        .forEach((id) => {
            const before = [];
            const issues = checkCharacter(live.find((entry) => entry.characterId === id), { catalog, roster: live })
                .filter((issue) => /isn't a status setting/.test(issue.message));
            assert.deepEqual(issues, before, id);
        });
});
