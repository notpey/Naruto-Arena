// Character Editor capabilities: physical and chakra damage, affliction defense, lines that happen
// on a later turn, invisible skills and lines, rules for when a skill can be used and who it can
// target, splash damage on the other enemies, cost reductions, "can't die", portrait changes and
// removing enemy afflictions. The engine parts are checked in real (test bench) matches.
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const S = require('../character-sentences');
const { runTestBench } = require('../services/testBench');
const { checkCharacter } = require('../character-builder-checks');
const { getBuilderCatalog } = require('../data/builder');

const clone = (value) => structuredClone(value);
const byId = (id) => live.find((character) => character.characterId === id);
const ALLIES = ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke'];
const ENEMIES = ['aburame-shino', 'nara-shikamaru', 'inuzuka-kiba'];

// Naruto with his first skill replaced by `effects` (free, no cooldown, single enemy).
function narutoWith(effects, extra = {}) {
    const naruto = clone(byId('uzumaki-naruto'));
    Object.assign(naruto.skills[0], { energy: [], cooldown: 0, target: 'single-enemy', classes: ['Chakra', 'Instant'], effects }, extra);
    return naruto;
}
function bench(character, steps, enemies = ENEMIES) {
    const result = runTestBench({ roster: live, character, allies: ALLIES, enemies, steps });
    assert.ok(result.ok, result.error);
    return result;
}
const unitIn = (frame, side, slot) => frame.units.find((unit) => unit.side === side && unit.slot === slot);
const cast = (skillId, slot = 0) => ({ do: 'cast', side: 'p1', slot: 0, skillId, target: { side: 'p2', slot } });

// A bare board for direct damage checks.
function board() {
    const players = [{ username: 'a', team: [0, 1, 2] }, { username: 'b', team: [3, 4, 5] }];
    const match = { matchId: 'caps', mode: 'training', players, board: battle.buildInitialBoard(players, live), chakraPools: {}, pendingTurns: {} };
    battle.getUnitState(match, 'b', 0);
    return { match, unit: match.board.b[0] };
}
const withStatus = (unit, metadata) => battle.applyStatus({ targetState: unit.state, statusId: 'test_status', duration: 3, sourceSkillId: null, sourceUsername: 'b', sourceSlot: 0, metadata: { helpful: true, ...metadata }, fresh: false });
const hit = (match, unit, amount, context) => battle.applyDamageToUnit(unit, amount, { match, sourceUsername: 'a', sourceSlot: 0, targetUsername: 'b', targetSlot: 0, ...context });

test('physical and chakra damage reduction only reduce their own type; piercing ignores them unless unpierceable', () => {
    const { match, unit } = board();
    withStatus(unit, { physicalDamageReductionFlat: 10, chakraDamageReductionFlat: 5 });
    hit(match, unit, 20, { skillClasses: ['Physical'] });
    assert.equal(unit.hp, 90);
    hit(match, unit, 20, { skillClasses: ['Chakra'] });
    assert.equal(unit.hp, 75);
    hit(match, unit, 20, { skillClasses: ['Physical'], ignoreDamageReduction: true });
    assert.equal(unit.hp, 55);
    const other = board();
    withStatus(other.unit, { unpierceablePhysicalDamageReductionFlat: 10 });
    hit(other.match, other.unit, 20, { skillClasses: ['Physical'], ignoreDamageReduction: true });
    assert.equal(other.unit.hp, 90);
    hit(other.match, other.unit, 20, { skillClasses: ['Chakra'], ignoreDamageReduction: true });
    assert.equal(other.unit.hp, 70);
});

test("a damage line's own type overrides the skill's Physical or Chakra class", () => {
    const naruto = narutoWith([{ type: 'damage', amount: 30, scope: 'target', metadata: { damageType: 'physical' } }]);
    const enemy = clone(byId('aburame-shino'));
    enemy.startStatuses = [...(enemy.startStatuses || []), { statusId: 'test_guard', duration: 99, metadata: { helpful: true, permanent: true, physicalDamageReductionFlat: 10, chakraDamageReductionFlat: 25, tooltipText: 'Guard.' } }];
    const roster = live.map((entry) => (entry.characterId === enemy.characterId ? enemy : entry));
    const result = runTestBench({ roster, character: naruto, allies: ALLIES, enemies: ENEMIES, steps: [cast(naruto.skills[0].id)] });
    assert.ok(result.ok, result.error);
    // The skill is a Chakra skill, but the line deals physical damage: 30 - 10.
    assert.equal(unitIn(result.frames.at(-1), 'p2', 0).hp, 80);
});

test('affliction defense absorbs only affliction damage and ends when it runs out', () => {
    const { match, unit } = board();
    withStatus(unit, { afflictionDefensePoints: 15, tooltipTextTemplate: '{afflictionDefensePoints} affliction defense.' });
    hit(match, unit, 20, {});
    assert.equal(unit.hp, 80, 'normal damage ignores it');
    hit(match, unit, 10, { afflictionDamage: true });
    assert.equal(unit.hp, 80, 'affliction damage is absorbed');
    const status = unit.state.statuses.find((entry) => entry.id === 'test_status');
    assert.equal(status.metadata.afflictionDefensePoints, 5);
    assert.equal(status.metadata.tooltipText, '5 affliction defense.');
    hit(match, unit, 10, { afflictionDamage: true });
    assert.equal(unit.hp, 75);
    assert.equal(unit.state.statuses.some((entry) => entry.id === 'test_status'), false);
});

test("a line set to 'the following turn' happens at the end of the user's next turn", () => {
    const naruto = narutoWith([]);
    const ctx = S.contextFor(naruto, naruto.skills[0]);
    naruto.skills[0].effects = [S.BY_ID.damage.create({ amount: 20, kind: 'normal', type: '', who: 'target' }, ctx),
        S.BY_ID.stun.create({ who: 'target', skills: 'all', turns: 1 }, ctx)];
    assert.ok(S.setDelay(naruto.skills[0].effects, 0, 1, ctx));
    const result = bench(naruto, [cast(naruto.skills[0].id), { do: 'endTurn' }, { do: 'endTurn' }, { do: 'endTurn' }]);
    const hp = result.frames.map((frame) => unitIn(frame, 'p2', 0).hp);
    assert.deepEqual(hp, [100, 100, 100, 100, 80]);
    // The waiting line reads back as the same sentence, and can be made immediate again.
    const found = S.readEffect(naruto.skills[0].effects[0]);
    assert.equal(found.sentence, 'damage');
    assert.equal(found.values.delay, 1);
    assert.match(S.describeSkill(naruto.skills[0], naruto), /^The following turn, Naruto deals 20 damage to the target\./);
    S.writeLine(naruto.skills[0].effects[0], { ...found.values, amount: 35 }, found.values, ctx);
    assert.equal(naruto.skills[0].effects[0].metadata.onExpireEffects[0].amount, 35);
    assert.match(naruto.skills[0].effects[0].metadata.tooltipText, /35 damage/);
    assert.ok(S.setDelay(naruto.skills[0].effects, 0, 0, ctx));
    assert.deepEqual(naruto.skills[0].effects[0], { type: 'damage', amount: 35, scope: 'target' });
});

test('live "next turn" effects open as lines that happen the following turn', () => {
    const kankuro = byId('kankuro-s');
    const found = S.readEffect(kankuro.skills[1].effects[1]);
    assert.equal(found.sentence, 'damage');
    assert.equal(found.values.kind, 'affliction');
    assert.equal(found.values.delay, 1);
    const oboro = byId('oboro').skills.find((skill) => /affliction damage on the following turn/.test(skill.skilldescription));
    assert.deepEqual(S.readEffect(oboro.effects[0]).values, { amount: 10, kind: 'normal', type: 'physical', who: 'target' });
    assert.equal(S.readEffect(oboro.effects[1]).values.starts, 'next');
});

test("a skill marked invisible hides its statuses from the other team; a line can be invisible on its own", () => {
    const naruto = narutoWith([{ type: 'apply_status', statusId: 'test_mark', duration: 2, scope: 'target', metadata: { harmful: true, tooltipText: 'Marked.' } },
        { type: 'apply_status', statusId: 'test_buff', duration: 2, scope: 'self', metadata: { helpful: true, tooltipText: 'Buffed.' } }], { invisible: true });
    const players = [{ username: 'a', team: [] }, { username: 'b', team: [] }];
    const roster = live.map((entry) => (entry.characterId === naruto.characterId ? naruto : entry));
    const indexOf = (id) => roster.findIndex((entry) => entry.characterId === id);
    players[0].team = ALLIES.map(indexOf); players[1].team = ENEMIES.map(indexOf);
    const match = { matchId: 'invisible', mode: 'training', players, board: battle.buildInitialBoard(players, roster),
        chakraPools: { a: {}, b: {} }, economy: { turnCounts: { a: 0, b: 0 } }, pendingTurns: {} };
    match.pendingTurns.a = { queueOrder: [0], queuedByActorSlot: { 0: { skillIndex: 0, targetSelection: [{ username: 'b', slot: 0 }] } } };
    battle.resolvePendingTurnSkills({ match, actingUsername: 'a', characters: roster });
    const mark = match.board.b[0].state.statuses.find((status) => status.id === 'test_mark');
    const buff = match.board.a[0].state.statuses.find((status) => status.id === 'test_buff');
    assert.equal(mark.metadata.invisible, true);
    assert.equal(mark.metadata.hideTooltipFromUnitOwner, true);
    assert.equal(buff.metadata.hideTooltipFromEnemy, true);

    const line = { type: 'apply_status', statusId: 'x', duration: 1, scope: 'target', metadata: { harmful: true } };
    S.setInvisible(line, true, { target: 'single-enemy' });
    assert.deepEqual(line.metadata, { harmful: true, invisible: true, hideTooltipFromUnitOwner: true });
    assert.equal(S.isInvisible(line), true);
    S.setInvisible(line, false, { target: 'single-enemy' });
    assert.deepEqual(line.metadata, { harmful: true });
});

test("a skill can't be used on a target already affected by it", () => {
    const naruto = narutoWith([{ type: 'apply_status', statusId: 'test_mark', duration: 3, scope: 'target', metadata: { harmful: true, turnDurationAnchor: 'source_turn', tooltipText: 'Marked.' } }],
        { targetCondition: { notAffectedByThisSkill: true } });
    const result = bench(naruto, [cast(naruto.skills[0].id), { do: 'endTurn' }, { do: 'endTurn' }, cast(naruto.skills[0].id, 0), cast(naruto.skills[0].id, 1)]);
    assert.match(result.frames.at(-2).note, /can't target Aburame Shino/);
    assert.equal(result.frames.at(-1).note, '');
});

test('skills that only target characters affected by a status, and only work while the user has one', () => {
    const shikamaru = byId('nara-shikamaru');
    const result = runTestBench({ roster: live, character: clone(shikamaru), allies: ['nara-shikamaru', 'haruno-sakura', 'uchiha-sasuke'], enemies: ENEMIES,
        steps: [{ do: 'cast', side: 'p1', slot: 0, skillId: shikamaru.skills[1].id }] });
    // His passive marks only the enemy opposite him, so only that enemy is bound.
    const bound = result.frames.at(-1).units.filter((unit) => unit.side === 'p2' && unit.statuses.some((status) => status.id === 'nara_shikamaru_shadow_neck_bind'));
    assert.deepEqual(bound.map((unit) => unit.slot), [0]);
    const naruto = narutoWith([{ type: 'damage', amount: 10, scope: 'target' }], { actorCondition: { statusId: 'test_ready' } });
    assert.match(bench(naruto, [cast(naruto.skills[0].id)]).frames.at(-1).note, /no one it can target|can't/);
});

test('a skill can deal damage to the other enemies (splash)', () => {
    const naruto = narutoWith([{ type: 'damage', amount: 15, scope: 'target' }, { type: 'damage', amount: 5, scope: 'all-other-enemy' }]);
    const frame = bench(naruto, [cast(naruto.skills[0].id, 1)]).frames.at(-1);
    assert.deepEqual([0, 1, 2].map((slot) => unitIn(frame, 'p2', slot).hp), [95, 85, 95]);
    assert.equal(S.readEffect({ type: 'damage', amount: 5, scope: 'all-other-enemy' }).values.who, 'all-other-enemy');
});

test('costs can go down: all skills by chakra type, or one named skill', () => {
    const skill = { id: 'test-skill', energy: ['Ninjutsu', 'Random', 'Random'], classes: [] };
    const state = (metadata) => ({ statuses: [{ id: 's', remainingTurns: 1, metadata }] });
    const cost = (metadata) => battle.computeEffectiveEnergyCost({ skill, actorState: state(metadata) });
    assert.equal(cost({ randomCostReductionForSkillIds: { 'test-skill': 1 } }).requiredRandom, 1);
    assert.equal(cost({ randomCostReductionForSkillIds: { 'other-skill': 1 } }).requiredRandom, 2);
    assert.equal(cost({ ninjutsuCostReduction: 1 }).reservedSpecific.ninjutsu, 0);
    const ctx = S.contextFor(byId('uzumaki-naruto'), byId('uzumaki-naruto').skills[0]);
    // "Chosen skills cost more or less" (it replaced "One skill costs less") saves the same shape for one skill.
    const line = S.BY_ID.skillCost.create({ skills: ['uzumaki-naruto-rasengan'], amount: 1, direction: 'less', turns: 2 }, ctx);
    assert.deepEqual(line.metadata.randomCostReductionForSkillIds, { 'uzumaki-naruto-rasengan': 1 });
    assert.equal(S.readEffect(line).sentence, 'skillCost');
    assert.equal(S.readEffect(S.BY_ID.costLess.create({ who: 'self', amount: 1, chakra: 'taijutsu', turns: 1 }, ctx)).values.chakra, 'taijutsu');
});

test("a character who can't die survives lethal damage, instant kills and executes", () => {
    const { match, unit } = board();
    withStatus(unit, { cannotDie: true });
    hit(match, unit, 500, {});
    assert.equal(unit.hp, 1);
    assert.notEqual(unit.alive, false);
    hit(match, unit, 10, { afflictionDamage: true, executeBelowHpThreshold: 30 });
    assert.equal(unit.hp, 1);
    assert.notEqual(unit.alive, false);
    const naruto = narutoWith([{ type: 'instant_kill', scope: 'target' }, { type: 'execute_threshold', thresholdHp: 100, scope: 'target' }]);
    const enemy = clone(byId('aburame-shino'));
    enemy.startStatuses = [...(enemy.startStatuses || []), { statusId: 'test_immortal', duration: 99, metadata: { helpful: true, permanent: true, cannotDie: true, tooltipText: "Can't die." } }];
    const roster = live.map((entry) => (entry.characterId === enemy.characterId ? enemy : entry));
    const result = runTestBench({ roster, character: naruto, allies: ALLIES, enemies: ENEMIES, steps: [cast(naruto.skills[0].id)] });
    assert.ok(result.ok, result.error);
    assert.equal(unitIn(result.frames.at(-1), 'p2', 0).alive, true);
});

test('new lines read back as themselves, and Rin\'s cleanse reads as removing enemy afflictions', () => {
    const naruto = byId('uzumaki-naruto');
    const ctx = S.contextFor(naruto, naruto.skills[0]);
    const cases = {
        reduction: { who: 'self', amount: 10, against: 'chakra', pierce: 'unpierceable', turns: 1 },
        afflictionDefense: { who: 'self', amount: 20, turns: 2 },
        cannotDie: { who: 'self', turns: 1 },
        portrait: { who: 'self', image: '/assets/x.png', turns: 2 },
        removeAfflictions: { who: 'target' },
        damageOverTime: { who: 'target', amount: 10, kind: 'piercing', type: 'chakra', turns: 2, starts: 'next' },
        healOverTime: { who: 'self', amount: 5, turns: 3, starts: 'now' },
    };
    Object.entries(cases).forEach(([id, values]) => {
        const effect = S.BY_ID[id].create(values, ctx);
        const found = S.readEffect(effect);
        assert.equal(found && found.sentence, id, id);
        Object.entries(values).forEach(([key, value]) => assert.equal(found.values[key], value, `${id}.${key}`));
    });
    assert.equal(S.BY_ID.reduction.create(cases.reduction, ctx).metadata.unpierceableChakraDamageReductionFlat, 10);
    assert.equal(S.BY_ID.portrait.create(cases.portrait, ctx).metadata.facePictureOverride, '/assets/x.png');
    // Admins moved Rin's cleanse ahead of her heal; it is still read as removing enemy afflictions.
    const rin = byId('nohara-rin');
    assert.ok(rin.skills[1].effects.some((effect) => S.readEffect(effect)?.sentence === 'removeAfflictions'));
});

test('the editor checks accept the new settings', () => {
    const catalog = getBuilderCatalog(live);
    const naruto = narutoWith([
        { type: 'damage', amount: 20, scope: 'target', metadata: { damageType: 'chakra' } },
        { type: 'damage', amount: 5, scope: 'all-other-enemy' },
        { type: 'apply_status', statusId: 'test_later', duration: 1, scope: 'target', metadata: { harmful: true, turnDurationAnchor: 'source_turn', tooltipText: 'Later.', onExpireEffects: [{ type: 'damage', amount: 10, metadata: { damageType: 'physical' } }] } },
        { type: 'apply_status', statusId: 'test_self', duration: 2, scope: 'self', metadata: { helpful: true, tooltipText: 'Guarded.', cannotDie: true, afflictionDefensePoints: 10,
            physicalDamageReductionFlat: 5, chakraDamageReductionFlat: 5, unpierceablePhysicalDamageReductionFlat: 5, unpierceableChakraDamageReductionFlat: 5,
            randomCostReductionForSkillIds: { 'uzumaki-naruto-rasengan': 1 }, taijutsuCostReduction: 1, facePictureOverride: '/assets/x.png' } },
    ], { invisible: true, targetCondition: { notAffectedByThisSkill: true, statusIdsAny: ['test_self'] } });
    const issues = checkCharacter(naruto, { catalog, roster: live }).filter((issue) => /Skill 1/.test(issue.where || ''));
    assert.deepEqual(issues, []);
});

// ---------------------------------------------------------------- passive lines
test('passive rules can land on all allies or all enemies, and can fire only once', () => {
    const naruto = clone(byId('uzumaki-naruto'));
    naruto.passive = { ...naruto.passive, rules: [
        { when: { event: 'matchStart' }, do: [{ type: 'apply_status', statusId: 'test_marked', duration: 99, metadata: { harmful: true, tooltipText: 'Marked.' }, on: 'enemies' }] },
        { when: { event: 'damaged' }, once: true, do: [{ type: 'damage', amount: 5, on: 'enemies' }] },
    ] };
    const attacker = live.find((character) => character.characterId === 'uchiha-sasuke');
    const hitSkill = attacker.skills.find((skill) => skill.target === 'single-enemy' && !skill.cooldown &&
        (skill.effects || []).some((effect) => effect.type === 'damage'));
    const enemies = ['uchiha-sasuke', 'nara-shikamaru', 'inuzuka-kiba'];
    const hitNaruto = { do: 'cast', side: 'p2', slot: 0, skillId: hitSkill.id, target: { side: 'p1', slot: 0 } };
    const result = bench(naruto, [{ do: 'endTurn' }, hitNaruto, { do: 'endTurn' }, { do: 'endTurn' }, hitNaruto], enemies);
    const first = result.frames[0];
    [0, 1, 2].forEach((slot) => assert.ok(unitIn(first, 'p2', slot).statuses.some((status) => status.id === 'test_marked'), `enemy ${slot} marked`));
    const last = result.frames.at(-1);
    // Hit twice, but the passive's damage to every enemy happened only the first time.
    assert.equal(unitIn(last, 'p2', 1).hp, 95);
    assert.equal(unitIn(last, 'p2', 2).hp, 95);
});

test('the passive offers every lasting line as always active, and any line as a trigger', () => {
    const always = S.SENTENCES.filter((sentence) => sentence.status && (sentence.fixedWho ? sentence.fixedWho === 'self'
        : !S.excludedWho(sentence.fields.find((field) => field.kind === 'who') || {}).includes('self'))).map((sentence) => sentence.id);
    ['reduction', 'afflictionDefense', 'cannotDie', 'defense', 'boost', 'healOverTime', 'invulnerable', 'costLess', 'skillCost', 'portrait']
        .forEach((id) => assert.ok(always.includes(id), `${id} can be always active`));
    ['damage', 'stun', 'heal', 'portrait', 'transform', 'removeAfflictions', 'gainChakra', 'cleanse'].forEach((id) => assert.ok(S.canTrigger(id), `${id} can be a trigger`));
});

test('a trigger line reads back, and changing its event, target and numbers keeps its status name', () => {
    const tsunade = byId('tsunade');
    const ctx = S.contextFor(tsunade, { name: 'passive' });
    const rule = S.createTrigger('healthBelow', 'portrait', { ...S.defaults('portrait'), image: '/assets/x.png' }, ctx);
    assert.deepEqual(rule.when, { event: 'healthBelow', who: 'owner', below: 50 });
    assert.equal(rule.once, true);
    assert.equal(rule.do[0].on, 'owner');
    assert.equal(rule.do[0].metadata.facePictureOverride, '/assets/x.png');
    const stun = S.createTrigger('enemySkillOnOwner', 'stun', S.defaults('stun'), ctx);
    assert.equal(stun.do[0].on, 'attacker');
    const statusId = stun.do[0].statusId;
    S.writeTrigger(stun, { turns: 2 }, ctx);
    S.writeTrigger(stun, { on: 'enemies' }, ctx);
    S.writeTrigger(stun, { event: 'healthBelow' }, ctx);
    S.writeTrigger(stun, { below: 30 }, ctx);
    S.writeTrigger(stun, { once: true }, ctx);
    const found = S.readTrigger(stun);
    assert.deepEqual({ event: found.event, below: found.below, once: found.once, on: found.on, turns: found.values.turns },
        { event: 'healthBelow', below: 30, once: true, on: 'enemies', turns: 2 });
    assert.equal(stun.do[0].statusId, statusId);
    // The attacker only exists for "an enemy uses a skill on her". A stun may also land on herself.
    assert.deepEqual(S.triggerTargets('stun', 'healthBelow').map((target) => target.id), ['owner', 'oppositeEnemy', 'randomEnemy', 'enemies']);
    const issues = checkCharacter({ ...clone(tsunade), passive: { ...tsunade.passive, rules: [rule, stun] } },
        { catalog: getBuilderCatalog(live), roster: live }).filter((issue) => /Passive/.test(issue.where || ''));
    assert.deepEqual(issues, []);
});

test('a quest can change the portrait', () => {
    const passive = { name: 'Quest' };
    const ctx = S.contextFor({ name: 'Test' }, { name: 'quest' });
    S.writeQuest(passive, { skills: 3, heal: 0, reduction: 0, boost: 0, partialStuns: false, swapFrom: '', swapTo: '', portrait: '/assets/y.png' }, null, ctx);
    assert.equal(passive.awakening.metadata.facePictureOverride, '/assets/y.png');
    assert.equal(S.readQuest(passive.awakening).portrait, '/assets/y.png');
    assert.match(passive.awakening.completedTooltipText, /changes appearance/);
});
