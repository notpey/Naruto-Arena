// Advanced mechanics (ACP Advanced Mechanics & Passive Builder update): the engine side of every new
// editor line, success events, event quests, trigger limits, dependent statuses and the defense-break
// cleanup. Every character here is made up (test/helpers/sandbox.js), so the live roster never matters.
const test = require('node:test');
const assert = require('node:assert/strict');
const battle = require('../battleLogic');
const { sandbox, character } = require('./helpers/sandbox');

const status = (statusId, metadata, duration = 1, scope = 'self') => ({ type: 'apply_status', statusId, duration, scope, metadata });
const hit = (amount, metadata) => ({ type: 'damage', amount, scope: 'target', ...(metadata ? { metadata } : {}) });
const passiveStatus = (s, username, slot = 0) => s.passive(username, slot);
const dummy = character('dummy', [
    { id: 'poke', effects: [hit(10)] },
    { id: 'chakra-poke', classes: ['Chakra', 'Instant'], effects: [hit(10)] },
    { id: 'physical-poke', classes: ['Physical', 'Instant'], effects: [hit(10)] },
    { id: 'affliction-poke', classes: ['Affliction', 'Instant'], effects: [hit(10, { afflictionDamage: true })] },
    { id: 'big-hit', effects: [hit(100)] },
    { id: 'self-shield', target: 'self', effects: [status('shield', { helpful: true, invulnerable: true })] },
]);

// ---------------------------------------------------------------- self-inflicted effects
test('self-damage: exact damage ignores the user\'s bonuses and defenses; the default stays as it was', () => {
    const roster = [character('kimi', [
        { id: 'buff', target: 'self', effects: [status('buff', { helpful: true, damageBonusFlat: 5, destructibleDefensePoints: 20 }, 99)] },
        { id: 'exact', effects: [hit(30), { type: 'damage', amount: 10, scope: 'self', metadata: { afflictionDamage: true, exactSelfDamage: true } }] },
        { id: 'boosted', effects: [hit(30), { type: 'damage', amount: 10, scope: 'self', metadata: { afflictionDamage: true } }] },
        { id: 'nonlethal', target: 'self', effects: [{ type: 'damage', amount: 500, scope: 'self', metadata: { afflictionDamage: true, minimumHp: 1 } }] },
    ]), dummy];
    let s = sandbox(roster, { p1: ['kimi'], p2: ['dummy'] });
    s.cast('p1', 0, 'buff').cast('p1', 0, 'exact', ['p2', 0]);
    assert.equal(s.hp('p1'), 90, 'exactly 10 to the user');
    assert.equal(s.hp('p2'), 65, 'the target still gets the bonus (30 + 5)');
    assert.equal(s.status('p1', 0, 'buff').metadata.destructibleDefensePoints, 20, 'the user\'s defense does not absorb it');
    s = sandbox(roster, { p1: ['kimi'], p2: ['dummy'] });
    s.cast('p1', 0, 'buff').cast('p1', 0, 'boosted', ['p2', 0]);
    assert.equal(s.hp('p1'), 85, 'without the setting, self-damage works as it always has (10 + 5)');
    s = sandbox(roster, { p1: ['kimi'], p2: ['dummy'] });
    s.cast('p1', 0, 'nonlethal');
    assert.equal(s.hp('p1'), 1);
    assert.notEqual(s.unit('p1').alive, false);
});

test('self-damage each turn and a self-stun', () => {
    const roster = [character('sandaime', [
        { id: 'seal', effects: [hit(40),
            status('seal_self_dot', { harmful: true, turnEndDamage: 20, afflictionDamage: true, exactSelfDamage: true, triggerOnApply: true }, 3),
            status('seal_self_stun', { harmful: true, cannotUseSkills: true }, 3)] },
        { id: 'jab', effects: [hit(10)] },
        { id: 'buff', target: 'self', effects: [status('buff', { helpful: true, damageBonusFlat: 5 }, 99)] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['sandaime'], p2: ['dummy'] });
    s.cast('p1', 0, 'buff').cast('p1', 0, 'seal', ['p2', 0]).endTurn('p1');
    assert.equal(s.hp('p1'), 80, '20 affliction to himself, not raised by his own +5');
    assert.ok(battle.isActorUnableToUseSkills(s.unit('p1').state), 'he is stunned by his own skill');
});

// ---------------------------------------------------------------- damage and cost modifiers
test('a skill-specific bonus changes only the chosen skill, and is used up when that skill is used', () => {
    const roster = [character('jirobo', [
        { id: 'arhat', effects: [hit(30), status('arhat_bonus', { helpful: true, skillDamageBonuses: { dumpling: 10 }, removeSelfOnSkillUseSkillIds: ['dumpling'] })] },
        { id: 'dumpling', effects: [hit(20)] },
        { id: 'other', effects: [hit(20)] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['jirobo'], p2: ['dummy'] });
    s.cast('p1', 0, 'arhat', ['p2', 0]);
    s.unit('p2').hp = 100;
    s.cast('p1', 0, 'other', ['p2', 0]);
    assert.equal(s.hp('p2'), 80, 'another skill is not boosted');
    s.cast('p1', 0, 'dumpling', ['p2', 0]);
    assert.equal(s.hp('p2'), 50, 'the chosen skill deals 10 more');
    assert.equal(s.status('p1', 0, 'arhat_bonus'), null, 'and the bonus is used up');
});

test('chosen skills can cost less random chakra, and costs never go below 0', () => {
    const skill = { id: 'dumpling', energy: ['Taijutsu', 'Random'], classes: [] };
    const cost = (metadata) => battle.computeEffectiveEnergyCost({ skill, actorState: { statuses: [{ id: 's', remainingTurns: 1, metadata }] } });
    assert.equal(cost({ randomCostReductionForSkillIds: { dumpling: 1 } }).requiredRandom, 0);
    assert.equal(cost({ randomCostReductionForSkillIds: { dumpling: 3 } }).requiredRandom, 0, 'never negative');
    assert.equal(cost({ randomCostReductionForSkillIds: { other: 1 } }).requiredRandom, 1, 'other skills are unchanged');
    assert.equal(cost({ randomCostIncreaseForSkillIds: { dumpling: 2 } }).requiredRandom, 3);
});

test('"take more damage from a class" counts every source of that class, and only that class', () => {
    const roster = [character('jiraiya', [
        { id: 'gamabunta', target: 'all-enemy', effects: [status('oil', { harmful: true, damageTakenBonusBySkillClass: { Affliction: 5 } }, 99, 'all-enemy')] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['jiraiya', 'dummy'], p2: ['dummy'] });
    s.cast('p1', 0, 'gamabunta');
    s.cast('p1', 1, 'affliction-poke', ['p2', 0]);
    assert.equal(s.hp('p2'), 85, "an ally's Affliction skill deals 5 more");
    s.cast('p1', 1, 'chakra-poke', ['p2', 0]);
    assert.equal(s.hp('p2'), 75, 'a Chakra skill is not amplified');
});

test("can't reduce damage and can't become invulnerable", () => {
    const roster = [character('jiraiya', [
        { id: 'bind', effects: [status('bind', { harmful: true, cannotReduceDamage: true, cannotBecomeInvulnerable: true, turnDurationAnchor: 'source_turn' }, 2, 'target')] },
    ]), character('tank', [
        { id: 'guard', target: 'self', effects: [status('guard', { helpful: true, damageReductionFlat: 10, invulnerable: true }, 3)] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['jiraiya', 'dummy'], p2: ['tank'] });
    s.cast('p1', 0, 'bind', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'guard').endTurn('p2');
    assert.ok(s.status('p2', 0, 'guard'), 'the guard is applied');
    assert.equal(battle.isUnitInvulnerableForSkill(s.unit('p2'), ['Chakra']), false, 'but its invulnerability does not work');
    s.cast('p1', 1, 'poke', ['p2', 0]);
    assert.equal(s.hp('p2'), 90, 'and damage reduction no longer reduces');
});

// ---------------------------------------------------------------- chakra over time
test('chakra each turn: gain, removal and stealing, and none of it continues after the holder dies', () => {
    const roster = [character('oro', [
        { id: 'manda', target: 'self', effects: [status('manda', { helpful: true, turnEndGainChakra: { chakraType: 'random', amount: 1 }, triggerOnApply: true }, 99)] },
        { id: 'drain', effects: [status('drain', { harmful: true, turnEndRemoveRandomChakra: 1, turnEndTrigger: 'source_turn', triggerOnApply: true }, 3, 'target')] },
        { id: 'steal', effects: [status('steal', { harmful: true, turnEndDrainRandomToSource: 1, turnEndTrigger: 'source_turn', triggerOnApply: true }, 3, 'target')] },
    ]), dummy];
    let s = sandbox(roster, { p1: ['oro'], p2: ['dummy'] }, { chakra: 0 });
    s.cast('p1', 0, 'manda').endTurn('p1');
    assert.equal(s.chakra('p1'), 1, 'one chakra at the end of the turn');
    s.cast('p2', 0, 'big-hit', ['p1', 0]).endTurn('p2').endTurn('p1');
    assert.equal(s.chakra('p1'), 1, 'no more chakra once the holder is dead');

    s = sandbox(roster, { p1: ['oro'], p2: ['dummy'] }, { chakra: 1 });
    s.cast('p1', 0, 'drain', ['p2', 0]).endTurn('p1');
    assert.equal(s.chakra('p2'), 3, 'removal takes chakra away');
    assert.equal(s.chakra('p1'), 4, 'and gives it to nobody');
    s = sandbox(roster, { p1: ['oro'], p2: ['dummy'] }, { chakra: 1 });
    s.cast('p1', 0, 'steal', ['p2', 0]).endTurn('p1');
    assert.equal(s.chakra('p2'), 3);
    assert.equal(s.chakra('p1'), 5, 'stealing moves it to this team');
});

test('removing one chakra type works (it used to stop the skill with an error)', () => {
    const roster = [character('neji', [{ id: 'palm', effects: [{ type: 'remove_chakra', amount: 1, chakraType: 'taijutsu', scope: 'target' }] }]), dummy];
    const s = sandbox(roster, { p1: ['neji'], p2: ['dummy'] }, { chakra: 2 });
    s.cast('p1', 0, 'palm', ['p2', 0]);
    assert.equal(s.match.chakraPools.p2.taijutsu, 1);
    assert.equal(s.chakra('p2'), 7);
});

// ---------------------------------------------------------------- skill locks and cooldowns
test('a skill lock is not a stun: "ignores partial stuns" does not lift it', () => {
    const state = { statuses: [
        { id: 'prison_lock', remainingTurns: 2, metadata: { helpful: true, cannotUseSkillIndices: [0, 1, 3] } },
        { id: 'tough', remainingTurns: 2, metadata: { helpful: true, ignoresPartialStuns: true } },
    ] };
    assert.equal(battle.isSkillIndexBlockedForActor(state, 0), true);
    assert.equal(battle.isSkillIndexBlockedForActor(state, 2), false, 'the skill that is not locked still works');
});

test('"skills they use get a longer cooldown" and frozen cooldowns', () => {
    const roster = [character('kido', [
        { id: 'tangle', effects: [status('tangle', { harmful: true, usedSkillCooldownIncrease: 1, turnDurationAnchor: 'source_turn' }, 2, 'target')] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['kido'], p2: ['dummy'] });
    s.cast('p1', 0, 'tangle', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.ok(battle.getSkillCooldownRemaining(s.unit('p2').state, 'poke') >= 1, 'a cooldown-free skill now has a cooldown');
});

// ---------------------------------------------------------------- counters and traps
test('a class-filtered counter only goes off on that class, and "keeps working" lets it go off again', () => {
    const roster = [character('kimi', [
        { id: 'camellia', target: 'self', effects: [status('camellia', { helpful: true, triggerOnEnemyHarmfulSkill: true,
            triggerOnEnemyHarmfulSkillClassesAny: ['Physical'], counterCancelsSkill: true, counterDamage: 10, counterDamageSkillClasses: ['Physical'],
            trapReappliesSelf: true }, 3)] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['kimi'], p2: ['dummy', 'dummy'] });
    s.cast('p1', 0, 'camellia').endTurn('p1');
    s.cast('p2', 0, 'chakra-poke', ['p1', 0]);
    assert.equal(s.hp('p1'), 90, 'a Chakra skill is not countered');
    s.cast('p2', 0, 'physical-poke', ['p1', 0]);
    assert.equal(s.hp('p1'), 90, 'a Physical skill is countered (cancelled)');
    assert.equal(s.hp('p2', 0), 90, 'and the attacker takes the counter damage');
    s.cast('p2', 1, 'physical-poke', ['p1', 0]);
    assert.equal(s.hp('p2', 1), 90, 'it keeps working for a second attacker');
    assert.equal(s.hp('p1'), 90);
});

test('a trap on all enemies punishes each enemy who uses a Physical skill without cancelling it', () => {
    const roster = [character('gai', [
        { id: 'counter-punch', target: 'all-enemy', effects: [status('punch_trap', { harmful: true, turnDurationAnchor: 'source_turn',
            triggerOnEnemyHarmfulSkill: true, triggerOnlyOnOwnerSkillUse: true, triggerOnEnemyHarmfulSkillClassesAny: ['Physical'],
            counterCancelsSkill: false, counterDamage: 20, counterDamageAttributedToStatusSource: true, trapReappliesSelf: true }, 1, 'all-enemy')] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['gai'], p2: ['dummy', 'dummy'] });
    s.cast('p1', 0, 'counter-punch').endTurn('p1');
    s.cast('p2', 0, 'physical-poke', ['p1', 0]);
    assert.equal(s.hp('p2', 0), 80, 'the first enemy takes 20');
    assert.equal(s.hp('p1'), 90, 'their skill still lands');
    s.cast('p2', 1, 'chakra-poke', ['p1', 0]);
    assert.equal(s.hp('p2', 1), 100, 'a Chakra skill does not set it off');
    s.cast('p2', 1, 'physical-poke', ['p1', 0]);
    assert.equal(s.hp('p2', 1), 80, 'a second enemy using a Physical skill takes 20 too');
});

// ---------------------------------------------------------------- event quests
const kimimaro = () => character('kimi', [
    { id: 'bone-sword', effects: [hit(25)] },
    { id: 'camellia', target: 'self', effects: [status('camellia_counter', { helpful: true, triggerOnEnemyHarmfulSkill: true, counterCancelsSkill: true }, 2)] },
    { id: 'harden', target: 'self', effects: [status('harden_trap', { helpful: true, triggerOnEnemyHarmfulSkill: true, counterCancelsSkill: false, counterDamage: 5 }, 2)] },
    { id: 'ribcage', target: 'self', effects: [status('ribcage', { helpful: true, invulnerable: true })] },
    { id: 'spine', hiddenFromSelectionViewer: true, effects: [hit(25)] },
    { id: 'fern', hiddenFromSelectionViewer: true, effects: [hit(30)] },
    { id: 'clematis', hiddenFromSelectionViewer: true, effects: [hit(40)] },
    { id: 'agility', hiddenFromSelectionViewer: true, target: 'self', effects: [status('agility', { helpful: true, invulnerable: true })] },
], { passive: { name: 'Cursed Seal', icon: '', description: '', awakening: {
    statusId: 'kimi_cursed_seal_awakened', progressGoal: 3,
    progressEvents: [
        { when: { event: 'becomesInvulnerable', whose: 'team' }, amount: 1 },
        { when: { event: 'counterSucceeds', whose: 'team' }, amount: 1 },
    ],
    progressTooltipTextTemplate: 'Progress: {awakeningProgress}/3.',
    completedTooltipText: 'Cursed Seal is complete.',
    metadata: { helpful: true, permanent: true, cannotBeCleansed: true, facePictureOverride: '/assets/cs.png',
        skillReplacements: { 'bone-sword': 'spine', camellia: 'fern', harden: 'clematis', ribcage: 'agility' } },
} } });

test('an event quest counts only what worked: invulnerability that works and counters that cancel', () => {
    const roster = [kimimaro(), character('jailer', [
        { id: 'no-invul', effects: [status('no_invul', { harmful: true, cannotBecomeInvulnerable: true, turnDurationAnchor: 'source_turn' }, 3, 'target')] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['kimi', 'dummy'], p2: ['dummy', 'jailer'] });
    const progress = () => passiveStatus(s, 'p1').metadata.awakeningProgress;
    assert.equal(progress(), 0);
    assert.match(passiveStatus(s, 'p1').metadata.tooltipText, /Progress: 0\/3/);
    s.cast('p1', 0, 'bone-sword', ['p2', 0]);
    assert.equal(progress(), 0, 'using an ordinary skill does not count');
    s.cast('p1', 1, 'self-shield');
    assert.equal(progress(), 1, "an ally's invulnerability counts for the team");
    s.cast('p1', 0, 'harden').endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(progress(), 1, 'a reaction that lets the skill land is not a successful counter');
    s.cast('p2', 1, 'no-invul', ['p1', 0]).endTurn('p2');
    s.cast('p1', 0, 'ribcage');
    assert.equal(progress(), 1, 'an invulnerability blocked by "cannot become invulnerable" does not count');
    s.cast('p1', 0, 'camellia').endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(progress(), 2, 'a counter that cancels counts');
    assert.match(passiveStatus(s, 'p1').metadata.tooltipText, /Progress: 2\/3/);
});

test('completing an event quest swaps all four skills, changes the portrait, and only rewards once', () => {
    const roster = [kimimaro(), dummy];
    const s = sandbox(roster, { p1: ['kimi', 'dummy'], p2: ['dummy'] });
    s.cast('p1', 0, 'ribcage');
    s.cast('p1', 1, 'self-shield');
    s.cast('p1', 0, 'ribcage');
    const reward = s.status('p1', 0, 'kimi_cursed_seal_awakened');
    assert.ok(reward, 'the quest is complete');
    assert.deepEqual(reward.metadata.skillReplacements, { 'bone-sword': 'spine', camellia: 'fern', harden: 'clematis', ribcage: 'agility' });
    assert.equal(reward.metadata.facePictureOverride, '/assets/cs.png');
    assert.equal(passiveStatus(s, 'p1').metadata.tooltipText, 'Cursed Seal is complete.');
    const swapped = [0, 1, 2, 3].map((skillIndex) => battle.resolveEffectiveSkill({
        characters: roster, rosterIndex: s.unit('p1').rosterIndex, skillIndex, actorState: s.unit('p1').state })?.id);
    assert.deepEqual(swapped, ['spine', 'fern', 'clematis', 'agility'], 'all four skills are swapped');
    s.cast('p1', 1, 'self-shield');
    assert.equal(s.unit('p1').state.statuses.filter((entry) => entry.id === 'kimi_cursed_seal_awakened').length, 1, 'the reward is given once');
});

test('chakra removed by the team counts per chakra, and "when the quest is completed" can lift a lock', () => {
    const roster = [character('jirobo', [
        { id: 'prison', target: 'self', effects: [
            { ...status('prison_lock', { helpful: true, cannotUseSkillIndices: [2], cannotBeCleansed: true }, 5), condition: { scope: 'self', missingStatusId: 'jirobo_cursed_seal_awakened' } }] },
        { id: 'drain', effects: [{ type: 'remove_random_chakra', amount: 2, scope: 'target' }] },
        { id: 'fist', effects: [hit(30)] },
    ], { passive: { name: 'Cursed Seal', icon: '', description: '', awakening: {
        statusId: 'jirobo_cursed_seal_awakened', progressGoal: 3,
        progressEvents: [{ when: { event: 'chakraRemoved', whose: 'team' }, amount: 1, perEventAmount: true }],
        metadata: { helpful: true, permanent: true },
    }, rules: [{ when: { event: 'questCompleted' }, do: [{ type: 'remove_status', statusId: 'prison_lock', on: 'owner' }] }] } }), dummy];
    const s = sandbox(roster, { p1: ['jirobo'], p2: ['dummy'] });
    s.cast('p1', 0, 'prison');
    assert.ok(s.status('p1', 0, 'prison_lock'), 'locked while the quest is incomplete');
    s.cast('p1', 0, 'fist', ['p2', 0]);
    assert.equal(s.hp('p2'), 100, 'the locked skill cannot be used');
    s.cast('p1', 0, 'drain', ['p2', 0]);
    assert.equal(passiveStatus(s, 'p1').metadata.awakeningProgress, 2, 'two chakra removed: two progress');
    s.cast('p1', 0, 'drain', ['p2', 0]);
    assert.ok(s.status('p1', 0, 'jirobo_cursed_seal_awakened'), 'complete at 3');
    assert.equal(s.status('p1', 0, 'prison_lock'), null, 'completing the quest lifted the lock');
    s.cast('p1', 0, 'fist', ['p2', 0]);
    assert.equal(s.hp('p2'), 70, 'the skill works again');
    s.cast('p1', 0, 'prison');
    assert.equal(s.status('p1', 0, 'prison_lock'), null, 'and the lock is no longer applied once the quest is done');
});

test('enemy cooldowns raised by the team count toward a quest', () => {
    const roster = [character('kido', [
        { id: 'tangle', effects: [status('tangle', { harmful: true, usedSkillCooldownIncrease: 1, turnDurationAnchor: 'source_turn' }, 2, 'target')] },
    ], { passive: { name: 'Cursed Seal', icon: '', description: '', awakening: {
        statusId: 'kido_awakened', progressGoal: 5,
        progressEvents: [{ when: { event: 'cooldownIncreased', whose: 'team' }, amount: 1, perEventAmount: true }],
        metadata: { helpful: true },
    } } }), dummy];
    const s = sandbox(roster, { p1: ['kido'], p2: ['dummy'] });
    s.cast('p1', 0, 'tangle', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(passiveStatus(s, 'p1').metadata.awakeningProgress, 1);
});

// ---------------------------------------------------------------- rules: limits, recipients, events
test('a rule fires at most its limit per turn and per match', () => {
    const roster = [character('rin', [], { passive: { name: 'Kit', icon: '', description: '', rules: [
        { when: { event: 'damaged' }, limit: { perTurn: 1, total: 2 }, do: [{ type: 'heal', amount: 5, on: 'owner' }] },
    ] } }), dummy];
    const s = sandbox(roster, { p1: ['rin'], p2: ['dummy'] });
    s.cast('p2', 0, 'poke', ['p1', 0]).cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(s.hp('p1'), 85, 'healed once this turn (100 - 20 + 5)');
    s.endTurn('p2').endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(s.hp('p1'), 80, 'healed again next turn (85 - 10 + 5)');
    s.endTurn('p2').endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.equal(s.hp('p1'), 70, 'but not a third time in the match');
});

test("a passive aura on the holder's allies leaves the holder out and ends when the holder dies", () => {
    const roster = [character('gai', [], { passive: { name: 'Validation', icon: '', description: '', rules: [
        { when: { event: 'matchStart' }, do: [{ type: 'apply_status', statusId: 'gai_aura', duration: 99, on: 'otherAllies',
            metadata: { helpful: true, damageBonusBySkillClass: { Physical: 5 }, removeOnSourceDeath: true } }] },
    ] } }), dummy];
    const s = sandbox(roster, { p1: ['gai', 'dummy', 'dummy'], p2: ['dummy'] });
    assert.equal(s.status('p1', 0, 'gai_aura'), null, 'not on Gai himself');
    assert.ok(s.status('p1', 1, 'gai_aura') && s.status('p1', 2, 'gai_aura'), 'on both allies');
    s.cast('p1', 1, 'physical-poke', ['p2', 0]);
    assert.equal(s.hp('p2'), 85, 'Physical skills of allies deal 5 more');
    s.cast('p1', 1, 'chakra-poke', ['p2', 0]);
    assert.equal(s.hp('p2'), 75, 'other classes do not');
    s.cast('p2', 0, 'big-hit', ['p1', 0]);
    assert.equal(s.status('p1', 1, 'gai_aura'), null, 'the aura ends with Gai');
});

test('"takes damage" can be limited to Physical hits from enemies, and act on the attacker', () => {
    const roster = [character('jiraiya', [
        { id: 'toad-bind', target: 'all-allies', effects: [status('toad_guard', { helpful: true, rules: [
            { when: { event: 'damaged', classesAny: ['Physical'], fromEnemyOnly: true }, do: [
                { type: 'apply_status', statusId: 'toad_invul', duration: 1, on: 'owner', metadata: { helpful: true, invulnerable: true } },
                { type: 'damage', amount: 5, on: 'attacker' }] },
        ] }, 2, 'all-allies')] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['jiraiya', 'dummy'], p2: ['dummy'] });
    s.cast('p1', 0, 'toad-bind').endTurn('p1');
    s.cast('p2', 0, 'chakra-poke', ['p1', 1]);
    assert.equal(s.status('p1', 1, 'toad_invul'), null, 'a Chakra hit does nothing');
    s.cast('p2', 0, 'physical-poke', ['p1', 1]);
    assert.ok(s.status('p1', 1, 'toad_invul'), 'a Physical hit makes the ally invulnerable');
    assert.equal(s.hp('p2'), 95, 'and the attacker takes 5');
});

test('a rule that keeps re-applying its own status stops at the safety limit', () => {
    const roster = [character('loop', [
        { id: 'go', target: 'self', effects: [status('looping', { helpful: true, rules: [
            { when: { event: 'statusApplied' }, do: [{ type: 'add_counter', counter: 'charges', amount: 1 },
                { type: 'apply_status', statusId: 'looping', duration: 1, on: 'owner', metadata: { helpful: true } }] },
        ] })] },
    ]), dummy];
    const s = sandbox(roster, { p1: ['loop'], p2: ['dummy'] });
    assert.doesNotThrow(() => s.cast('p1', 0, 'go'));
});

// ---------------------------------------------------------------- dependent statuses and defense breaks
const jiroboPrison = () => character('jirobo', [
    { id: 'prison', effects: [
        status('prison_defense', { helpful: true, destructibleDefensePoints: 30, removeStatusIdsFromEnemyOnBreak: ['prison_drain'] }, 99),
        status('prison_power', { helpful: true, damageBonusFlat: 5, endsWithCasterStatusId: 'prison_defense' }, 99),
        status('prison_weaken', { harmful: true, nonAfflictionDamageDebuffFlat: 10, endsWithCasterStatusId: 'prison_defense', removeOnSourceDeath: true }, 99, 'target'),
        status('prison_drain', { harmful: true, turnEndRemoveRandomChakra: 1, turnEndTrigger: 'source_turn' }, 99, 'target'),
    ] },
    { id: 'small-shield', target: 'self', effects: [status('small_shield', { helpful: true, destructibleDefensePoints: 5 }, 3)] },
]);
const breaker = character('breaker', [
    { id: 'break', effects: [{ type: 'destroy_destructible_defense', scope: 'target' }] },
    { id: 'big-hit', effects: [hit(100)] },
    { id: 'poke', effects: [hit(10)] },
]);

test('dependent statuses end when their parent defense is destroyed by damage, but not by unrelated defense', () => {
    const s = sandbox([jiroboPrison(), breaker], { p1: ['jirobo'], p2: ['breaker'] });
    s.cast('p1', 0, 'small-shield').cast('p1', 0, 'prison', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'poke', ['p1', 0]);
    assert.ok(s.status('p1', 0, 'prison_power'), 'a hit the small shield and part of the prison absorb ends nothing');
    assert.ok(s.status('p2', 0, 'prison_weaken'));
    s.cast('p2', 0, 'big-hit', ['p1', 0]);
    s.endTurn('p2');
    assert.equal(s.status('p1', 0, 'prison_defense'), null, 'the prison defense is gone');
    assert.equal(s.status('p1', 0, 'prison_power'), null, 'its damage bonus ended with it');
    assert.equal(s.status('p2', 0, 'prison_weaken'), null, 'the weakening on the enemy ended with it');
    assert.equal(s.status('p2', 0, 'prison_drain'), null, 'and so did the chakra drain');
});

test('dependent statuses also end when the defense is explicitly destroyed', () => {
    const s = sandbox([jiroboPrison(), breaker], { p1: ['jirobo'], p2: ['breaker'] });
    s.cast('p1', 0, 'prison', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'break', ['p1', 0]);
    s.endTurn('p2');
    assert.equal(s.status('p2', 0, 'prison_drain'), null);
    assert.equal(s.status('p2', 0, 'prison_weaken'), null);
    assert.equal(s.status('p1', 0, 'prison_power'), null);
});

test("a broken defense ends only its own caster's linked statuses, not an ally's copy of the same status", () => {
    // Two characters with the same skill drain two different enemies. Before the fix, breaking the
    // first one's defense also ended the second one's drain.
    const s = sandbox([jiroboPrison(), breaker], { p1: ['jirobo', 'jirobo'], p2: ['breaker', 'breaker'] });
    s.cast('p1', 0, 'prison', ['p2', 0]);
    s.cast('p1', 1, 'prison', ['p2', 1]);
    s.endTurn('p1');
    assert.ok(s.status('p2', 0, 'prison_drain') && s.status('p2', 1, 'prison_drain'), 'both enemies are drained');
    s.cast('p2', 0, 'break', ['p1', 0]);
    assert.equal(s.status('p2', 0, 'prison_drain'), null, "the first caster's drain ended with his defense");
    assert.ok(s.status('p2', 1, 'prison_drain'), "the second caster's drain stays: his defense is intact");
});
