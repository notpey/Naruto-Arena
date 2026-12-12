// Dec 12 cleanup of Sandaime, Shodai and Nidaime Hokage and Shukaku Gaara before testing: Nidaime's
// Water Control passive, A World of Trees' 3-turn physical cost increase, and A World of Trees'
// defense ending with Shodai. Played on the code roster.
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const { play, unitIn } = require('./helpers/rulesHarness');

const byId = (id) => live.find((character) => character.characterId === id);
const FOES = ['inuzuka-kiba', 'rock-lee', 'aburame-shino'];
const garouga = byId('inuzuka-kiba').skills.find((skill) => skill.name === 'Garouga').id;
const hp = (snapshots, unit) => unitIn(snapshots, unit).hp;
const statusIds = (snapshots, unit) => unitIn(snapshots, unit).statuses.map((line) => line.split(' ')[0]);

test('Nidaime: Water Control heals his team 5 when an enemy uses a cost-increased skill', () => {
    const nidaime = byId('nidaime-hokage');
    assert.equal(nidaime.passive.name, 'Water Control');
    assert.equal(nidaime.passive.description, "When an enemy uses a cost-increased skill, Nidaime's team heals 5 hp.");

    const run = (costUp) => play(live, ['nidaime-hokage', 'haruno-sakura', 'uchiha-sasuke'], FOES, (m) => {
        m.setHp('p1', 0, 50);
        m.setHp('p1', 1, 50);
        if (costUp) m.give('p2', 0, 'test_cost_up', { harmful: true, randomCostIncrease: 1 });
        m.cast('p2', 0, garouga, ['p1', 2]);
    });
    const healed = run(true);
    assert.equal(hp(healed, 'p1:0'), 55, 'Nidaime heals 5');
    assert.equal(hp(healed, 'p1:1'), 55, 'and so does Sakura');
    const plain = run(false);
    assert.equal(hp(plain, 'p1:0'), 50, 'no increased cost: no heal');
    assert.equal(hp(plain, 'p1:1'), 50);
});

test('Nidaime: skill text matches the kit', () => {
    const skill = (name) => byId('nidaime-hokage').skills.find((entry) => entry.name === name);
    const bringer = skill('Bringer of Darkness');
    assert.equal(bringer.effects[0].metadata.counterEffectsToAttacker[0].duration, 2);
    assert.match(bringer.skilldescription, /1 extra random chakra for 2 turns/);
    const wall = skill('Water Formation Wall');
    assert.deepEqual(wall.classes, ['Strategic', 'Instant']);
    assert.match(wall.skilldescription, /costs 1 extra random chakra instead/);
});

test('Shodai: A World of Trees makes enemy physical skills cost more for its full 3 turns', () => {
    const costUp = 'shodai_hokage_a_world_of_trees_costmore';
    const cooldownUp = 'shodai_hokage_a_world_of_trees_cooldownpenalty';
    const snapshots = play(live, ['shodai-hokage', 'haruno-sakura', 'uchiha-sasuke'], FOES, (m) => {
        m.cast('p1', 0, 'shodai-hokage-a-world-of-trees');
        for (let turn = 0; turn < 8; turn += 1) m.endTurn(turn % 2 ? 'p2' : 'p1');
    });
    // The cost increase lasts exactly as long as the 3-turn cooldown increase beside it.
    const has = (at, id) => statusIds([snapshots[at]], 'p2:0').includes(id);
    snapshots.forEach((snapshot, at) => assert.equal(has(at, costUp), has(at, cooldownUp), `after: ${snapshot.step}`));
    assert.ok(snapshots.filter((_, at) => has(at, costUp)).length >= 6, 'it lasted through 3 rounds');
    assert.ok(!has(snapshots.length - 1, costUp), 'and then ended');
});

test('Shodai: all of A World of Trees\' defense ends when Shodai dies', () => {
    const defenses = ['shodai_hokage_a_world_of_trees_defense', 'shodai_hokage_a_world_of_trees_defense_2',
        'shodai_hokage_a_world_of_trees_defense_3'];
    const snapshots = play(live, ['shodai-hokage', 'haruno-sakura', 'uchiha-sasuke'], FOES, (m) => {
        m.cast('p1', 0, 'shodai-hokage-a-world-of-trees');
        m.endTurn('p1');
        m.endTurn('p2');
        m.endTurn('p1');
        m.endTurn('p2');
        m.endTurn('p1');
        // Strip Shodai's own defense so one hit kills him.
        const shodai = m.match.board.p1[0];
        shodai.state.statuses = shodai.state.statuses.filter((status) => !defenses.includes(status.id));
        m.setHp('p1', 0, 1);
        m.cast('p2', 0, garouga, ['p1', 0]);
    });
    assert.equal(unitIn(snapshots, 'p1:0').alive, false, 'Shodai died');
    const sakura = statusIds(snapshots, 'p1:1');
    defenses.forEach((id) => assert.ok(!sakura.includes(id), `${id} ended with him`));
});

test('Shodai: Tree Wave Destruction\'s damage the following turn is physical', () => {
    const run = (bonus) => play(live, ['shodai-hokage', 'haruno-sakura', 'uchiha-sasuke'], FOES, (m) => {
        if (bonus) m.give('p2', 0, 'test_physical_vulnerable', { harmful: true, damageTakenBonusBySkillClass: { Physical: 5 } }, 5);
        m.cast('p1', 0, 'shodai-hokage-tree-wave-destruction', ['p2', 0]);
        m.endTurn('p1');
        m.endTurn('p2');
        m.endTurn('p1');
    });
    const plain = run(false);
    const vulnerable = run(true);
    // 5 now and 10 the following turn; a character who takes 5 more from Physical takes it on both.
    assert.equal(hp(plain, 'p2:0'), 85);
    assert.equal(hp(vulnerable, 'p2:0'), 75, 'the delayed 10 counts as physical damage');
});

test('Text fixes: Sandaime, Shodai and Shukaku', () => {
    assert.match(byId('sandaime-hokage').skills.find((skill) => skill.name === 'Dead Demon Consuming Seal').skilldescription,
        /it continues even if the target dies\./);
    const shodai = byId('shodai-hokage');
    assert.ok(!JSON.stringify(shodai).includes('turn turn'));
    assert.ok(!JSON.stringify(shodai).includes('Tree Strangulation (Transformed)'));
    assert.ok(!byId('shukaku-gaara').skills[0].skilldescription.includes('effects stacks'));
});
