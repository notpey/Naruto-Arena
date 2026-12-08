// Shukaku Gaara: his ACP kit wired to work as his descriptions say, on engine support any character
// can use:
//   - damage and rule damage bonusPerStatusMetadata { scope: 'target' } ("10 per stack they carry")
//   - status setting scaleFromHolderStatusMetadata (defense from the holder's own stacks)
//   - status settings endsAfterOwnerUsesSkill, endsWithPlacedStatusId, healRemainingDefenseOnExpire,
//     destructibleDefenseFromHolderHealth, defenseCannotBeDestroyedByEnemies
//   - conditions { targetRelation: 'enemy' | 'ally' } for "an enemy or an ally" skills
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const SL = require('../character-sentences');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');
const { runTestBench } = require('../services/testBench');

const gaara = live.find((character) => character.characterId === 'shukaku-gaara');
const ALLIES = ['shukaku-gaara', 'uzumaki-naruto', 'haruno-sakura'];
const ENEMIES = ['uchiha-sasuke', 'aburame-shino', 'inuzuka-kiba'];
const SAND_CLAW = 'shukaku-gaara-sand-claw';
const PRISON = 'shukaku-gaara-constricting-sand-prison';
const MARK = 'shukaku_gaara_sand_claw_mark';
const ALLY_MARK = 'shukaku_gaara_sand_claw_ally_mark';
const end = { do: 'endTurn' };
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId,
    ...(target ? { target: { side: target[0], slot: target[1] } } : {}) });
const setHealth = (side, slot, hp) => ({ do: 'setHealth', side, slot, hp });
const run = (steps, enemies = ENEMIES) => {
    const result = runTestBench({ roster: live, character: gaara, allies: ALLIES, enemies, steps });
    assert.equal(result.ok, true, result.error);
    return result.frames;
};
const unit = (frame, side, slot) => frame.units.find((entry) => entry.side === side && entry.slot === slot);
const hp = (frame, side, slot) => unit(frame, side, slot).hp;
const statusOf = (frame, side, slot, statusId) => unit(frame, side, slot).statuses.find((status) => status.id === statusId);
const has = (frame, side, slot, statusId) => Boolean(statusOf(frame, side, slot, statusId));
const stacks = (frame, side, slot, statusId) => statusOf(frame, side, slot, statusId)?.counters?.['sand claw'] || 0;
// "This character has 85 destructible defense."
const defense = (frame, side, slot, statusId) => Number((statusOf(frame, side, slot, statusId)?.text.match(/has (\d+) destructible defense/) || [])[1]);
// Ten Sand Claws on an ally finish the quest (each use and each team turn end count).
const awaken = () => Array.from({ length: 10 }, () => [cast('p1', 0, SAND_CLAW, ['p1', 1]), end, end]).flat();

test('Sand Claw: an enemy takes 15 piercing damage and a stack; an ally gets 20 defense and a stack', () => {
    const frames = run([cast('p1', 0, SAND_CLAW, ['p2', 0]), cast('p1', 0, SAND_CLAW, ['p1', 1])]);
    assert.equal(hp(frames[1], 'p2', 0), 85);
    assert.equal(stacks(frames[1], 'p2', 0, MARK), 1);
    assert.equal(has(frames[1], 'p2', 0, 'shukaku_gaara_sand_claw_defense'), false, 'enemies get no defense');
    assert.equal(hp(frames[2], 'p1', 1), 100, 'allies take no damage');
    assert.ok(has(frames[2], 'p1', 1, 'shukaku_gaara_sand_claw_defense'));
    assert.equal(stacks(frames[2], 'p1', 1, ALLY_MARK), 1);
    assert.equal(has(frames[2], 'p1', 1, MARK), false);
    assert.ok(has(frames[2], 'p1', 0, 'shukaku_gaara_sand_claw_defense_2'), 'Gaara gains 10 defense');
});

test('Sand Claw again: every marked enemy takes 10 piercing damage per stack, marked allies gain 10 defense per stack', () => {
    const frames = run([
        cast('p1', 0, SAND_CLAW, ['p2', 0]), end, end,
        cast('p1', 0, SAND_CLAW, ['p2', 0]), end, end,
        cast('p1', 0, SAND_CLAW, ['p1', 1]), end, end,
        setHealth('p2', 0, 100),
        cast('p1', 0, SAND_CLAW, ['p2', 1]),
    ]);
    const last = frames.at(-1);
    // Sasuke carries 2 stacks: 20 piercing damage, even though Shino was the one hit.
    assert.equal(hp(last, 'p2', 0), 80);
    assert.equal(hp(last, 'p2', 1), 85, 'Shino takes Sand Claw itself, before his first stack');
    assert.equal(stacks(last, 'p2', 1, MARK), 1);
    assert.equal(defense(last, 'p1', 1, 'shukaku_gaara_sand_claw_stack_defense'), 10);
    assert.equal(has(last, 'p1', 2, 'shukaku_gaara_sand_claw_stack_defense'), false, 'unmarked allies get nothing');
    // The defense lasts through the enemy's turn.
    const after = run([
        cast('p1', 0, SAND_CLAW, ['p1', 1]), end, end,
        cast('p1', 0, SAND_CLAW, ['p2', 0]), end,
    ]);
    assert.ok(has(after.at(-1), 'p1', 1, 'shukaku_gaara_sand_claw_stack_defense'));
});

test('Shukaku Take-Over: the quest swaps the skills and gives defense equal to health that enemies can\'t destroy', () => {
    const frames = run([setHealth('p1', 0, 70), ...awaken()]);
    const last = frames.at(-1);
    assert.ok(has(last, 'p1', 0, 'shukaku_gaara_shukaku_take_over_awakened'), 'the quest is complete');
    assert.equal(hp(last, 'p1', 0), 70);
    assert.equal(defense(last, 'p1', 0, 'shukaku_gaara_shukaku_take_over_defense'), 70, 'defense equal to his health');
    assert.match(statusOf(last, 'p1', 0, 'shukaku_gaara_shukaku_take_over_defense').text, /Enemy effects can't destroy it/);
});

test('Supreme Sand Claw: 25 to every enemy and 25 defense to every ally, plus 10 per stack, then the stacks are used up', () => {
    const targets = [['p2', 0], ['p2', 0], ['p2', 1], ['p1', 1], ['p1', 1], ['p1', 1], ['p1', 2], ['p1', 1], ['p1', 1], ['p1', 1]];
    const steps = [];
    targets.forEach((target) => steps.push(cast('p1', 0, SAND_CLAW, target), setHealth('p2', 0, 100), setHealth('p2', 1, 100), end, end));
    const before = run(steps).at(-1);
    assert.equal(stacks(before, 'p2', 0, MARK), 2);
    assert.equal(stacks(before, 'p2', 1, MARK), 1);
    assert.equal(stacks(before, 'p1', 1, ALLY_MARK), 6);
    assert.equal(stacks(before, 'p1', 2, ALLY_MARK), 1);
    const frames = run([...steps, setHealth('p2', 0, 100), setHealth('p2', 1, 100), setHealth('p2', 2, 100), cast('p1', 0, SAND_CLAW)]);
    const last = frames.at(-1);
    assert.equal(hp(last, 'p2', 0), 100 - 45);
    assert.equal(hp(last, 'p2', 1), 100 - 35);
    assert.equal(hp(last, 'p2', 2), 100 - 25);
    assert.equal(defense(last, 'p1', 0, 'shukaku_gaara_supreme_sand_claw_defense'), 25);
    assert.equal(defense(last, 'p1', 1, 'shukaku_gaara_supreme_sand_claw_defense'), 85);
    assert.equal(defense(last, 'p1', 2, 'shukaku_gaara_supreme_sand_claw_defense'), 35);
    [['p2', 0, MARK], ['p2', 1, MARK], ['p1', 1, ALLY_MARK], ['p1', 2, ALLY_MARK]].forEach(([side, slot, id]) =>
        assert.equal(has(last, side, slot, id), false, `${side} ${slot} has no stacks left`));
});

test('Constricting Sand Prison: Taijutsu cost and weaker Physical skills until they act; Gaara can\'t use it meanwhile', () => {
    const frames = run([
        cast('p1', 0, PRISON, ['p2', 0]), end,
        cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', ['p1', 1]), end, end, end, end, end,
        cast('p1', 0, PRISON, ['p2', 1]),
    ]);
    const placed = frames[1];
    assert.ok(has(placed, 'p2', 0, 'shukaku_gaara_constricting_sand_prison'));
    assert.ok(has(placed, 'p1', 0, 'shukaku_gaara_constricting_sand_prison_lockskills'), 'Gaara is locked out of it');
    // Sasuke's Shadow Shuriken (20 Physical) deals 20 less, then the prison ends.
    const hit = frames[3];
    assert.equal(hp(hit, 'p1', 1), 100);
    assert.equal(has(hit, 'p2', 0, 'shukaku_gaara_constricting_sand_prison'), false, 'the prison ends once they use a skill');
    assert.equal(frames.at(-1).note, '', 'Gaara can use it again once it has ended');
    assert.ok(has(frames.at(-1), 'p2', 1, 'shukaku_gaara_constricting_sand_prison'));

    // Off cooldown, but Sasuke still carries it.
    const blocked = run([cast('p1', 0, PRISON, ['p2', 0]), end, end, end, end, end, end, cast('p1', 0, PRISON, ['p2', 1])]);
    assert.notEqual(blocked.at(-1).note, '', 'Gaara cannot use it while it is in effect');
    assert.doesNotMatch(blocked.at(-1).note, /cooldown/);
    assert.equal(has(blocked.at(-1), 'p2', 1, 'shukaku_gaara_constricting_sand_prison'), false);

    const prison = gaara.skills.find((skill) => skill.id === PRISON).effects[0];
    const cost = battle.computeEffectiveEnergyCost({ skill: { id: 'x', energy: ['Ninjutsu'], classes: [] },
        actorState: { statuses: [{ id: prison.statusId, remainingTurns: 1, metadata: prison.metadata }] } });
    assert.equal(cost.reservedSpecific.taijutsu, 1, 'skills cost 1 more Taijutsu chakra');
});

test('Sand Reconstruction: 15 defense each turn for 3 turns, and what is left heals Gaara', () => {
    const frames = run([setHealth('p1', 0, 50), cast('p1', 0, 'shukaku-gaara-sand-reconstruction'), end, end, end, end, end, end, end, end]);
    assert.equal(hp(frames.at(-1), 'p1', 0), 95, 'three unbroken shields heal 15 each');
});

test('Shukaku Awakening: Drilling Air Bullet gets past a counter', () => {
    const fight = (awakening) => run([
        ...awaken(),
        awakening ? cast('p1', 0, 'shukaku-gaara-sand-reconstruction') : cast('p1', 1, 'uzumaki-naruto-shadow-clones'), end,
        cast('p2', 0, 'hatake-kakashi-sharingan-counter'), end,
        cast('p1', 0, PRISON, ['p2', 0]),
    ], ['hatake-kakashi', 'aburame-shino', 'inuzuka-kiba']).at(-1);
    assert.equal(hp(fight(true), 'p2', 0), 40, 'Drilling Air Bullet lands');
    assert.equal(hp(fight(false), 'p2', 0), 100, 'without Shukaku Awakening it is countered');
});

test('Character Editor: every Shukaku Gaara line and rule reads as a plain line', () => {
    gaara.skills.forEach((skill) => skill.effects.forEach((effect) => {
        assert.ok(SL.readEffect(effect) || SL.readStatusCard(effect), `${skill.name} has a line the editor can't read`);
    }));
    gaara.passive.rules.forEach((rule) => assert.ok(SL.readTrigger(rule), 'a passive rule the editor can\'t read'));
    assert.deepEqual(checkCharacter(gaara, { catalog: getBuilderCatalog(live), roster: live }), []);
    const prison = SL.readStatusCard(gaara.skills.find((skill) => skill.id === PRISON).effects[0]);
    assert.deepEqual(prison.parts.map((part) => part.sentence), ['costMore', 'classBoost']);
    assert.equal(prison.parts[0].values.chakra, 'taijutsu');
    // The two Sand Claw stacks are told apart in the stack pickers.
    const labels = SL.contextFor(gaara, gaara.skills[0]).stacks.map((stack) => stack.label);
    assert.deepEqual(labels.filter((label) => label.startsWith('Sand Claw')).sort(), ['Sand Claw (on allies)', 'Sand Claw (on enemies)']);
});

test('Character Editor: the new lines build what they read back', () => {
    const ctx = SL.contextFor(gaara, gaara.skills[0]);
    [
        ['damagePerTheirStack', { amount: 25, kind: 'normal', type: 'physical', who: 'all-enemy', per: 10, stack: `${MARK}|sandClaw` }],
        ['defensePerStack', { who: 'all-allies', amount: 25, turns: 1, per: 10, stack: `${ALLY_MARK}|sandClaw` }],
        ['defenseFromHealth', { who: 'self', turns: 99, protect: 'protected' }],
        ['defense', { who: 'self', amount: 15, turns: 1, after: 'heal' }],
        ['spendStacks', { stack: `${MARK}|sandClaw`, who: 'all-enemy' }],
        ['skillsPierce', { turns: 1, what: 'counters-reflects', skills: ['shukaku-gaara-drilling-air-bullet'] }],
        ['costMore', { who: 'target', turns: 2, which: '', amount: 1, chakra: 'taijutsu' }],
    ].forEach(([id, values]) => {
        const effect = SL.BY_ID[id].create(values, ctx);
        assert.deepEqual(SL.readEffect(effect).values, values, id);
    });
    const stackOn = SL.BY_ID.stackOn.create({ name: 'Sand Claw', who: 'target', max: 99, turns: 99, kind: 'harmful' }, { ...ctx, newStatusId: (id) => id });
    assert.deepEqual(SL.readEffect(stackOn).values, { name: 'Sand Claw', who: 'target', max: 99, turns: 99, kind: 'harmful' });
    const relation = SL.BY_ID.damage.create({ amount: 15, kind: 'piercing', type: 'physical', who: 'target' }, ctx);
    SL.setCondition(relation, 'target-enemy');
    assert.deepEqual(relation.condition, { targetRelation: 'enemy' });
    assert.deepEqual(SL.readEffect(relation).condition, { id: 'target-enemy' });
    assert.equal(SL.canTrigger('stackOn'), true);
    assert.equal(SL.canTrigger('damagePerTheirStack'), true);
});

test('deploy migration: wires the live Shukaku Gaara and keeps his art and text', async () => {
    const server = require('../server.js');
    // Shukaku Gaara as published in the ACP: effects as the admin built them, no rules.
    const asLive = structuredClone(gaara);
    asLive.facePicture = 'https://example.com/gaara.png';
    asLive.skills.forEach((skill) => { skill.effects = [{ type: 'damage', amount: 1, scope: 'target' }]; delete skill.actorCondition;
        skill.skillimage = `https://example.com/${skill.id}.png`; });
    asLive.skills[3].skilldescription = 'Edited in the ACP.';
    delete asLive.passive.rules;
    const store = new Map([
        ['characters', { key: 'characters', characters: [asLive] }],
        ['character_migrations', { key: 'character_migrations', completed: { 'yashamaru-kit-2026-12-05': new Date() } }],
    ]);
    server.__setTestAppStateCollection({
        findOne: async ({ key }) => store.get(key) || null,
        updateOne: async ({ key }, update) => { store.set(key, { ...(store.get(key) || {}), ...(update.$set || {}) }); },
    });
    try {
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'shukaku-gaara');
        assert.equal(loaded.facePicture, 'https://example.com/gaara.png');
        assert.equal(loaded.skills[3].skilldescription, 'Edited in the ACP.');
        const untouched = ['shukaku-gaara-thick-sand-coat', 'shukaku-gaara-drilling-air-bullet'];
        loaded.skills.forEach((skill, index) => {
            assert.equal(skill.skillimage, `https://example.com/${skill.id}.png`);
            if (untouched.includes(skill.id)) assert.deepEqual(skill.effects, [{ type: 'damage', amount: 1, scope: 'target' }]);
            else assert.deepEqual(skill.effects, gaara.skills[index].effects);
        });
        assert.deepEqual(loaded.skills[1].actorCondition, { missingStatusId: 'shukaku_gaara_constricting_sand_prison_lockskills' });
        assert.deepEqual(loaded.passive.rules, gaara.passive.rules);
        assert.deepEqual(loaded.passive.awakening, gaara.passive.awakening);
        assert.ok(store.get('character_migrations')['completed.shukaku-gaara-kit-2026-12-08']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});

test('deploy migration: the defense from Sand Claw stacks shows Sand Claw\'s icon and name', async () => {
    const server = require('../server.js');
    // The live Gaara as the earlier migrations left him: the stack defense has no icon or name.
    const asLive = structuredClone(gaara);
    const stackDefense = (character) => character.passive.rules
        .flatMap((rule) => rule.do).find((action) => action.statusId === 'shukaku_gaara_sand_claw_stack_defense');
    delete stackDefense(asLive).metadata.statusIcon;
    delete stackDefense(asLive).metadata.sourceSkillName;
    asLive.skills[0].skillimage = 'https://example.com/sand-claw.png';
    const done = new Date();
    const store = new Map([
        ['characters', { key: 'characters', characters: [asLive] }],
        ['character_migrations', { key: 'character_migrations', completed: { 'yashamaru-kit-2026-12-05': done,
            'shukaku-gaara-kit-2026-12-08': done, 'shukaku-gaara-tooltips-2026-12-08': done } }],
    ]);
    server.__setTestAppStateCollection({
        findOne: async ({ key }) => store.get(key) || null,
        updateOne: async ({ key }, update) => { store.set(key, { ...(store.get(key) || {}), ...(update.$set || {}) }); },
    });
    try {
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'shukaku-gaara');
        const { metadata } = stackDefense(loaded);
        assert.equal(metadata.statusIcon, 'https://example.com/sand-claw.png', 'uses the live Sand Claw art');
        assert.equal(metadata.sourceSkillName, 'Sand Claw');
        assert.ok(store.get('character_migrations')['completed.shukaku-gaara-stack-defense-icon-2026-12-08']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});

test('tooltips: Sand Claw stacks show their running totals, one idea per line', () => {
    const frames = run([cast('p1', 0, SAND_CLAW, ['p2', 0]), end, end, cast('p1', 0, SAND_CLAW, ['p2', 0])]);
    assert.equal(statusOf(frames.at(-1), 'p2', 0, MARK).text, 'Sand Claw stacks: 2.\n' +
        'Each time Gaara uses Sand Claw, this character takes 20 piercing physical damage.\n' +
        'Supreme Sand Claw deals 20 more damage to them and removes the stacks.');
    const prison = run([cast('p1', 0, PRISON, ['p2', 0])]).at(-1);
    assert.equal(statusOf(prison, 'p2', 0, 'shukaku_gaara_constricting_sand_prison').text.split('\n').length, 3);
});

test('Jirobo: Earth Prison\'s defense tooltip is current and its weakening effects are harmful', () => {
    const jirobo = live.find((character) => character.characterId === 'jirobo');
    const prison = jirobo.skills.find((skill) => skill.id === 'jirobo-earth-prison-of-magnificent-nothingness');
    assert.equal(prison.effects[0].metadata.tooltipText, 'This character has 50 destructible defense.');
    prison.effects.filter((effect) => effect.metadata?.damageDebuffBySkillClass).forEach((effect) => {
        assert.equal(effect.metadata.harmful, true, effect.statusId);
        assert.equal(effect.metadata.helpful, undefined, effect.statusId);
    });
});
