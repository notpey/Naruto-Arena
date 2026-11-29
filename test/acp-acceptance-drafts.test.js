// Acceptance: the mechanics in the current ACP drafts (Orochimaru, Jirobo, Kimimaro, Kidomaru, Maito
// Gai, Sandaime) built with the editor's own lines (character-sentences.js) or Rules, then played
// in the engine. Characters are rebuilt here from their draft descriptions with made-up numbers
// where the drafts give none; nothing on the live roster or in the database changes.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../character-sentences');
const battle = require('../battleLogic');
const { sandbox, character } = require('./helpers/sandbox');

// Builds skills from editor lines: each line is [sentenceId, values, extra?] where extra can set a
// condition ({ id, status }), "ends early" settings, or metadata to add.
function build(characterId, name, skills, extra = {}) {
    const shell = character(characterId, skills.map((skill) => ({ ...skill, effects: [] })), { name, ...extra });
    shell.skills.forEach((skill, index) => {
        const ctx = S.contextFor(shell, skill);
        (skills[index].lines || []).forEach(([id, values, more = {}]) => {
            const effect = S.BY_ID[id].create({ ...S.defaults(id), ...values }, ctx);
            if (more.condition) S.setCondition(effect, more.condition.id, more.condition.health, more.condition.status);
            if (more.metadata) effect.metadata = { ...(effect.metadata || {}), ...more.metadata };
            if (more.statusId) effect.statusId = more.statusId;
            skill.effects.push(effect);
        });
        (skills[index].raw || []).forEach((effect) => skill.effects.push(effect));
        delete skill.lines; delete skill.raw;
    });
    return shell;
}
const enemy = character('enemy', [
    { id: 'jab', effects: [{ type: 'damage', amount: 10, scope: 'target' }] },
    { id: 'physical-jab', classes: ['Physical', 'Instant'], effects: [{ type: 'damage', amount: 10, scope: 'target' }] },
    { id: 'chakra-jab', classes: ['Chakra', 'Instant'], effects: [{ type: 'damage', amount: 10, scope: 'target' }] },
    { id: 'big-hit', effects: [{ type: 'damage', amount: 200, scope: 'target' }] },
    { id: 'kill-shot', effects: [{ type: 'damage', amount: 95, scope: 'target', metadata: { ignoreDamageReduction: true } }] },
]);

test('Orochimaru: Manda gives 1 random chakra every turn and +10 to Kusanagi only, until he dies', () => {
    const oro = build('orochimaru', 'Orochimaru', [
        { id: 'kusanagi', lines: [['damage', { amount: 25 }]] },
        { id: 'cursed-seal', lines: [['damage', { amount: 15 }]] },
        { id: 'manda', lines: [['damage', { amount: 45 }],
            ['gainChakraEachTurn', { amount: 1, chakra: 'random', turns: 99, starts: 'now' }],
            ['skillBoost', { skills: ['kusanagi'], amount: 10, direction: 'more', turns: 99 }]] },
    ]);
    const s = sandbox([oro, enemy], { p1: ['orochimaru'], p2: ['enemy'] }, { chakra: 0 });
    s.cast('p1', 0, 'manda', ['p2', 0]).endTurn('p1');
    assert.equal(s.chakra('p1'), 1, '1 chakra at the end of the turn');
    s.unit('p2').hp = 100;
    s.cast('p1', 0, 'kusanagi', ['p2', 0]);
    assert.equal(s.hp('p2'), 65, 'Kusanagi deals 25 + 10');
    s.cast('p1', 0, 'cursed-seal', ['p2', 0]);
    assert.equal(s.hp('p2'), 50, 'Cursed Seal Technique is not boosted');
    s.endTurn('p2').endTurn('p1');
    assert.equal(s.chakra('p1'), 2, 'and again the next turn');
    s.cast('p2', 0, 'big-hit', ['p1', 0]).endTurn('p2').endTurn('p1');
    assert.equal(s.chakra('p1'), 2, 'no chakra once Orochimaru is dead');
});

test('Jirobo: Earth Prison steals, weakens and locks until its defense breaks; the quest unlocks and cheapens skills', () => {
    const quest = 'jirobo_cursed_seal_awakened';
    const jirobo = build('jirobo', 'Jirobo', [
        { id: 'arhat', lines: [['damage', { amount: 30 }],
            ['skillBoost', { skills: ['dumpling'], amount: 10, direction: 'more', turns: 1, until: 'used' }],
            ['skillCost', { skills: ['dumpling'], amount: 1, direction: 'less', turns: 1 }, { condition: { id: 'self-has', status: quest } }]] },
        { id: 'dumpling', target: 'all-enemy', energy: ['Taijutsu', 'Random'], lines: [['damage', { amount: 20, who: 'all-enemy' }]] },
        { id: 'prison', lines: [
            ['defense', { who: 'self', amount: 50, turns: 99 }, { statusId: 'prison_defense' }],
            ['weaken', { who: 'target', amount: 10, turns: 99 }, { metadata: { endsWithCasterStatusId: 'prison_defense', removeOnSourceDeath: true } }],
            ['stealChakraEachTurn', { who: 'target', amount: 1, turns: 99, starts: 'next' }, { metadata: { endsWithCasterStatusId: 'prison_defense', removeOnSourceDeath: true } }],
            ['lockSkills', { slots: [0, 1, 3], turns: 99 }, { statusId: 'prison_lock', condition: { id: 'self-lacks', status: quest },
                metadata: { endsWithOwnerStatusId: 'prison_defense' } }]] },
        { id: 'terra-shield', target: 'self', lines: [['invulnerable', { who: 'self', turns: 1 }]] },
    ], { passive: { name: 'Cursed Seal', icon: '', description: '', awakening: {
        statusId: quest, progressGoal: 5, progressEvents: [{ when: { event: 'chakraRemoved', whose: 'team' }, amount: 1, perEventAmount: true }],
        metadata: { helpful: true, permanent: true, facePictureOverride: '/assets/jirobo-cs.png' },
    }, rules: [S.createTrigger('questCompleted', 'removeStatus', { status: 'prison_lock', who: 'self' }, { name: 'Jirobo', skills: [], stacks: [], statuses: [], skillName: (id) => id, newStatusId: (id) => id })] } });
    const s = sandbox([jirobo, enemy], { p1: ['jirobo'], p2: ['enemy'] }, { chakra: 2 });
    s.cast('p1', 0, 'prison', ['p2', 0]).endTurn('p1');
    assert.ok(s.status('p1', 0, 'prison_lock'), 'his other skills are locked');
    assert.ok(battle.isSkillIndexBlockedForActor(s.unit('p1').state, 0));
    assert.equal(battle.isSkillIndexBlockedForActor(s.unit('p1').state, 2), false, 'the prison itself is not');
    s.cast('p2', 0, 'jab', ['p1', 0]);
    assert.equal(s.status('p1', 0, 'prison_defense').metadata.destructibleDefensePoints, 50, 'the enemy deals 10 less (10 - 10 = 0)');
    s.endTurn('p2').endTurn('p1');
    assert.equal(s.chakra('p2'), 7, 'one chakra stolen each turn');
    assert.equal(s.passive('p1').metadata.awakeningProgress, 1, 'which counts toward the quest');
    // Break the prison: everything tied to it ends, unrelated statuses stay.
    s.cast('p2', 0, 'big-hit', ['p1', 0]);
    s.endTurn('p2');
    ['prison_lock'].forEach((id) => assert.equal(s.status('p1', 0, id), null, `${id} ended with the defense`));
    assert.equal(s.unit('p2').state.statuses.some((entry) => /weaken|steal/.test(entry.id)), false, 'the weakening and the drain ended');
});

test('Jirobo after his quest: the prison no longer locks, and Arhat Fist makes Dumpling cheaper and stronger', () => {
    const quest = 'jirobo_cursed_seal_awakened';
    const jirobo = build('jirobo', 'Jirobo', [
        { id: 'arhat', lines: [['damage', { amount: 30 }],
            ['skillBoost', { skills: ['dumpling'], amount: 10, direction: 'more', turns: 1, until: 'used' }],
            ['skillCost', { skills: ['dumpling'], amount: 1, direction: 'less', turns: 1 }, { condition: { id: 'self-has', status: quest } }]] },
        { id: 'dumpling', energy: ['Taijutsu', 'Random'], lines: [['damage', { amount: 20 }]] },
        { id: 'prison', lines: [['lockSkills', { slots: [0, 1], turns: 99 }, { statusId: 'prison_lock', condition: { id: 'self-lacks', status: quest } }]] },
    ], { passive: { name: 'Cursed Seal', icon: '', description: '', awakening: { statusId: quest, progressGoal: 1, startingProgress: 0,
        progressEvents: [{ when: { event: 'chakraRemoved', whose: 'team' }, amount: 1, perEventAmount: true }], metadata: { helpful: true } } } });
    const s = sandbox([jirobo, enemy], { p1: ['jirobo'], p2: ['enemy'] });
    const cost = () => battle.computeEffectiveEnergyCost({ skill: jirobo.skills[1], actorState: s.unit('p1').state }).requiredRandom;
    s.cast('p1', 0, 'arhat', ['p2', 0]);
    assert.equal(cost(), 1, 'before the quest, Arhat Fist does not make Dumpling cheaper');
    battle.applyStatus({ targetState: s.unit('p1').state, statusId: quest, duration: 99, sourceUsername: 'p1', sourceSlot: 0, metadata: { helpful: true } });
    s.unit('p2').hp = 100;
    s.cast('p1', 0, 'arhat', ['p2', 0]);
    assert.equal(cost(), 0, 'after it, Dumpling costs 1 less');
    s.cast('p1', 0, 'dumpling', ['p2', 0]);
    assert.equal(s.hp('p2'), 40, 'and deals 10 more once (100 - 30 - 30)');
    s.cast('p1', 0, 'prison');
    assert.equal(s.status('p1', 0, 'prison_lock'), null, 'the prison no longer locks his skills');
});

test('Jirobo: after the first turn, each turn the prison lasts adds 5 damage permanently (built with Rules)', () => {
    const jirobo = character('jirobo', [
        { id: 'prison', target: 'self', effects: [{ type: 'apply_status', statusId: 'prison_defense', duration: 99, scope: 'self', metadata: {
            helpful: true, destructibleDefensePoints: 50, tooltipText: 'Earth Prison.',
            rules: [{ when: { event: 'turnEnds' }, do: [{ type: 'apply_status', statusId: 'prison_growth', duration: 99, on: 'owner',
                metadata: { helpful: true, permanent: true, damageBonusFlat: 5, mergeNumericAddKeys: ['damageBonusFlat'], tooltipTextTemplate: 'Jirobo deals {damageBonusFlat} additional damage.' } }] }] } }] },
        { id: 'fist', effects: [{ type: 'damage', amount: 30, scope: 'target' }] },
    ]);
    const s = sandbox([jirobo, enemy], { p1: ['jirobo'], p2: ['enemy'] });
    s.cast('p1', 0, 'prison').endTurn('p1');
    assert.equal(s.status('p1', 0, 'prison_growth'), null, 'nothing on the turn it was used');
    s.endTurn('p2').endTurn('p1');
    s.endTurn('p2').endTurn('p1');
    assert.equal(s.status('p1', 0, 'prison_growth').metadata.damageBonusFlat, 10, '+5 for each later turn');
    // The prison ends (as if its defense were destroyed).
    s.unit('p1').state.statuses = s.unit('p1').state.statuses.filter((entry) => entry.id !== 'prison_defense');
    s.endTurn('p2').endTurn('p1');
    assert.equal(s.status('p1', 0, 'prison_defense'), null, 'the prison is gone');
    assert.equal(s.status('p1', 0, 'prison_growth').metadata.damageBonusFlat, 10, 'the damage it gave stays, and stops growing');
});

test('Sandaime: Dead Demon Consuming Seal hurts and stuns both of them, bypasses protection, and ends if he dies', () => {
    const sandaime = build('sandaime', 'Sandaime Hokage', [
        { id: 'seal', classes: ['Affliction', 'Instant'], lines: [
            ['damageOverTime', { who: 'target', amount: 40, kind: 'affliction', turns: 99, starts: 'now' }, { metadata: { removeOnSourceDeath: true, cannotBeRemoved: true } }],
            ['stun', { who: 'target', skills: 'all', turns: 99 }, { metadata: { removeOnSourceDeath: true } }],
            ['cantProtect', { who: 'target', what: 'both', turns: 99 }, { metadata: { removeOnSourceDeath: true } }],
            ['damageOverTime', { who: 'self', amount: 20, kind: 'affliction', turns: 99, starts: 'now' }],
            ['stun', { who: 'self', skills: 'all', turns: 99 }]] },
    ]);
    const target = character('tank', [{ id: 'guard', target: 'self', effects: [{ type: 'apply_status', statusId: 'guard', duration: 5, scope: 'self',
        metadata: { helpful: true, invulnerable: true, damageReductionFlat: 10 } }] }, { id: 'kill-shot', effects: [{ type: 'damage', amount: 95, scope: 'target' }] }]);
    const s = sandbox([sandaime, target], { p1: ['sandaime'], p2: ['tank', 'tank'] });
    s.cast('p1', 0, 'seal', ['p2', 0]).endTurn('p1');
    assert.equal(s.hp('p2', 0), 60, '40 affliction to the enemy');
    assert.equal(s.hp('p1'), 80, '20 affliction to himself');
    assert.ok(battle.isActorUnableToUseSkills(s.unit('p1').state), 'Sandaime is stunned');
    assert.ok(battle.isActorUnableToUseSkills(s.unit('p2', 0).state), 'and so is the enemy');
    assert.equal(battle.isUnitInvulnerableForSkill(s.unit('p2', 0), ['Physical']), false, 'the enemy cannot become invulnerable');
    s.cast('p2', 1, 'kill-shot', ['p1', 0]);
    s.endTurn('p2');
    assert.equal(s.unit('p2', 0).state.statuses.some((entry) => (entry.metadata || {}).cannotReduceDamage || (entry.metadata || {}).turnEndDamage === 40), false,
        'everything on the enemy ends when Sandaime dies');
});

test("Sandaime: while Enma is active, the first killing blow leaves him at 20 health (built with Rules)", () => {
    const sandaime = character('sandaime', [{ id: 'enma', target: 'self', effects: [{ type: 'apply_status', statusId: 'enma_guard', duration: 99, scope: 'self', metadata: {
        helpful: true, minimumHp: 1, tooltipText: 'Enma will save Sandaime once.',
        rules: [{ when: { event: 'healthBelow', who: 'owner', below: 2 }, once: true, do: [
            { type: 'heal', amount: 19, on: 'owner' }, { type: 'remove_status', statusId: 'enma_guard', on: 'owner' }] }] } }] }]);
    const s = sandbox([sandaime, enemy], { p1: ['sandaime'], p2: ['enemy'] });
    s.cast('p1', 0, 'enma').endTurn('p1');
    s.cast('p2', 0, 'big-hit', ['p1', 0]);
    assert.equal(s.hp('p1'), 20, 'he survives at 20');
    assert.equal(s.status('p1', 0, 'enma_guard'), null, 'only the first time');
    s.cast('p2', 0, 'big-hit', ['p1', 0]);
    assert.equal(s.unit('p1').alive, false, 'the next killing blow kills him');
});

test('Kidomaru: a sprung trap marks the enemy for Spider War Bow, whose kill refreshes its cooldown', () => {
    const kido = build('kidomaru', 'Kidomaru', [
        { id: 'kunai-trap', lines: [['trap', { who: 'target', when: 'any', cancel: 'land', damage: 20, hit: 'piercing-physical', turns: 1 }]] },
        { id: 'bow', cooldown: 1, lines: [['damage', { amount: 45, kind: 'piercing' }],
            ['damage', { amount: 10, kind: 'piercing' }, { condition: { id: 'target-has', status: 'kidomaru_triggered' } }]] },
    ], { passive: { name: 'Cursed Seal', icon: '', description: '', rules: [
        { when: { event: 'trapSprung', whose: 'team' }, do: [{ type: 'apply_status', statusId: 'kidomaru_triggered', duration: 1, on: 'attacker',
            metadata: { harmful: true, turnDurationAnchor: 'source_turn', tooltipText: 'Triggered a trap.' } }] },
        { when: { event: 'ownerKills', skillIds: ['bow'], relation: 'enemy' }, do: [{ type: 'clear_cooldown', skillIds: ['bow'], on: 'owner' }] },
    ] } });
    const s = sandbox([kido, enemy], { p1: ['kidomaru'], p2: ['enemy'] });
    s.cast('p1', 0, 'kunai-trap', ['p2', 0]).endTurn('p1');
    s.cast('p2', 0, 'jab', ['p1', 0]);
    assert.equal(s.hp('p2'), 80, 'the trap deals 20 piercing physical');
    assert.ok(s.status('p2', 0, 'kidomaru_triggered'), 'and marks the enemy who set it off');
    s.endTurn('p2');
    // 50 health: 45 alone would not kill, 45 + 10 against a marked enemy does.
    s.unit('p2').hp = 50;
    s.cast('p1', 0, 'bow', ['p2', 0]);
    assert.equal(s.unit('p2').alive, false, 'Spider War Bow deals 45 + 10 to a marked enemy');
    assert.equal(battle.getSkillCooldownRemaining(s.unit('p1').state, 'bow'), 0, 'the kill refreshes its cooldown');
});

test("Maito Gai: Leaf Whirlwind's reaction hits back at Physical skills, keeps working, and lets them land", () => {
    const gai = build('gai', 'Maito Gai', [
        { id: 'leaf-whirlwind', lines: [['damage', { amount: 30 }],
            ['counter', { who: 'self', setOff: 'Physical', cancel: 'land', damage: 20, hit: 'physical', stun: 0, repeat: 'keep', turns: 1 }]] },
    ]);
    const s = sandbox([gai, enemy], { p1: ['gai'], p2: ['enemy', 'enemy'] });
    s.cast('p1', 0, 'leaf-whirlwind', ['p2', 0]).endTurn('p1');
    s.cast('p2', 1, 'chakra-jab', ['p1', 0]);
    assert.equal(s.hp('p2', 1), 100, 'a Chakra skill does not set it off');
    s.cast('p2', 1, 'physical-jab', ['p1', 0]);
    assert.equal(s.hp('p2', 1), 80, 'a Physical skill takes 20');
    assert.equal(s.hp('p1'), 80, 'and still lands');
    s.cast('p2', 0, 'physical-jab', ['p1', 0]);
    assert.equal(s.hp('p2', 0), 50, 'it keeps working for the next Physical skill (100 - 30 from Leaf Whirlwind - 20)');
});
