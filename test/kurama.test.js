const { test } = require('node:test');
const assert = require('node:assert/strict');

const characters = [...require('../data/characters'), require('./fixtures/legacy-sakura-dummy')];
const { buildInitialBoard, resolvePendingTurnSkills, computeTargetOptions } = require('../battleLogic');
const SL = require('../character-sentences.js');

const index = (id) => characters.findIndex((character) => character.characterId === id);
const pool = () => ({ taijutsu: 20, ninjutsu: 20, bloodline: 20, genjutsu: 20 });
const STACK = 'kurama_calamity_stacks';
const SKILL = { claw: 0, sweep: 1, bomb: 2, hide: 3 };

const matchFor = () => {
    const dummy = index('test-sakura-dummy');
    const players = [
        { username: 'a', team: [index('kurama')] },
        { username: 'b', team: [dummy, dummy, dummy] },
    ];
    const match = {
        matchId: 'kurama', players, board: buildInitialBoard(players, characters),
        chakraPools: { a: pool(), b: pool() }, economy: { turnCounts: { a: 0, b: 0 } }, pendingTurns: {},
    };
    Object.entries(match.board).forEach(([username, units]) => units.forEach((unit) => { unit.username = username; }));
    return match;
};
const kurama = (match) => match.board.a[0];
const enemies = (match) => match.board.b;
const cast = (match, skillIndex, slot = 0) => {
    match.pendingTurns.a = { queueOrder: [0], queuedByActorSlot: {
        0: { skillIndex, targetSelection: [{ username: 'b', slot }] },
    } };
    resolvePendingTurnSkills({ match, actingUsername: 'a', characters });
    kurama(match).state.cooldowns = {};
};
const stacks = (match) => {
    const status = kurama(match).state.statuses.find((entry) => entry.id === STACK);
    return status ? Number(status.metadata.calamityOfTheNineTails) || 0 : 0;
};
const has = (unit, id) => unit.state.statuses.some((status) => status.id === id && status.remainingTurns > 0);
const makeInvulnerable = (unit) => unit.state.statuses.push({ id: 'test_invulnerable', remainingTurns: 3, metadata: { invulnerable: true } });

test('Kurama has 120 health and his four skills read as editor lines', () => {
    const match = matchFor();
    assert.equal(kurama(match).hp, 120);
    const definition = characters[index('kurama')];
    definition.skills.forEach((skill) => skill.effects.forEach((effect) =>
        assert.ok(SL.readEffect(effect), `${skill.name} has no special lines`)));
});

test('Savage Claw and Tail Sweep add to one Calamity of the Nine-Tails total', () => {
    const match = matchFor();
    cast(match, SKILL.claw);
    assert.equal(stacks(match), 1);
    cast(match, SKILL.sweep);
    assert.equal(stacks(match), 2, 'both skills give the same stack');
});

test('Savage Claw is one hit: 25, or 35 against an enemy at 50 health or less', () => {
    const match = matchFor();
    enemies(match)[0].hp = 55;
    cast(match, SKILL.claw, 0);
    assert.equal(enemies(match)[0].hp, 30, 'above 50 health: 25 damage, not a second hit after dropping below');
    enemies(match)[1].hp = 50;
    cast(match, SKILL.claw, 1);
    assert.equal(enemies(match)[1].hp, 15, 'at 50 health: 35 damage');
});

test('Tail Sweep hits everyone and stuns only enemies at 50 health or less', () => {
    const match = matchFor();
    enemies(match)[0].hp = 50;
    enemies(match)[1].hp = 60;
    cast(match, SKILL.sweep);
    assert.deepEqual(enemies(match).map((unit) => unit.hp), [35, 45, 85]);
    assert.equal(has(enemies(match)[0], 'kurama_tail_sweep_stun'), true);
    assert.equal(has(enemies(match)[1], 'kurama_tail_sweep_stun'), false, 'health is checked before the sweep lands');
    assert.equal(has(enemies(match)[2], 'kurama_tail_sweep_stun'), false);
});

test('Bijuu Dama needs a stack, deals 10 more per stack to every enemy, then spends them', () => {
    const match = matchFor();
    const options = computeTargetOptions({ match, actingUsername: 'a', actorSlot: 0, skillIndex: SKILL.bomb, characters });
    assert.equal(options.targets.length, 0, 'no stacks: Bijuu Dama cannot be used');

    cast(match, SKILL.claw, 0);
    cast(match, SKILL.sweep);
    enemies(match).forEach((unit) => { unit.hp = 100; });
    cast(match, SKILL.bomb);
    assert.deepEqual(enemies(match).map((unit) => unit.hp), [55, 55, 55], '25 + 2 stacks x 10 on each enemy');
    assert.equal(stacks(match), 0);
    assert.equal(has(kurama(match), STACK), false, 'the stacks are gone, so Bijuu Dama needs a new one');
});

test('Bijuu Dama ignores invulnerability only at 2 or more stacks', () => {
    const match = matchFor();
    cast(match, SKILL.claw, 1);
    makeInvulnerable(enemies(match)[0]);
    enemies(match).forEach((unit) => { unit.hp = 100; });
    cast(match, SKILL.bomb);
    assert.equal(enemies(match)[0].hp, 100, '1 stack: the invulnerable enemy is not hit');
    assert.equal(enemies(match)[1].hp, 65);

    cast(match, SKILL.claw, 1);
    cast(match, SKILL.claw, 2);
    enemies(match).forEach((unit) => { unit.hp = 100; });
    cast(match, SKILL.bomb);
    assert.equal(enemies(match)[0].hp, 55, '2 stacks: the invulnerable enemy is hit too');
});

test('the deploy update finishes the live Kurama and keeps admin edits', () => {
    const { applyCharacterUpdates1129 } = require('../services/characterUpdates1129');
    const seed = characters[index('kurama')];
    // Kurama as built in the editor: a stack per skill, Bijuu Dama gaining one, no rules.
    const live = structuredClone(seed);
    live.skills[0].effects = [{ type: 'damage', amount: 25, scope: 'target' }];
    live.skills[2].effects = [{ type: 'damage', amount: 25, scope: 'all-enemy' }];
    delete live.skills[2].actorCondition;
    delete live.skills[2].ignoreInvulnerabilityAtStacks;
    live.skills[1].skillimage = 'https://example.invalid/admin-art.png';
    live.skills[1].cooldown = 3;
    live.maxHealth = 130;
    const fixed = applyCharacterUpdates1129(live, seed);
    assert.deepEqual(fixed.skills[0].effects, seed.skills[0].effects);
    assert.deepEqual(fixed.skills[2].ignoreInvulnerabilityAtStacks, seed.skills[2].ignoreInvulnerabilityAtStacks);
    assert.equal(fixed.skills[1].skillimage, 'https://example.invalid/admin-art.png');
    assert.equal(fixed.skills[1].cooldown, 3);
    assert.equal(fixed.maxHealth, 130);
    assert.deepEqual(applyCharacterUpdates1129(fixed, seed), fixed, 'a second run changes nothing');
});

test('Rehabilitated Gaara, Tayuya, Tsunade and Shizune are on the active roster list', () => {
    const { ACTIVE_ROSTER_IDS } = require('../data/activeRoster');
    ['rehabilitated-gaara', 'tayuya', 'tsunade', 'shizune', 'kurama'].forEach((id) =>
        assert.ok(ACTIVE_ROSTER_IDS.includes(id), `${id} gets deploy-time updates`));
});

test('editor: a second "Gain a stack" with the same name adds to the same stack', () => {
    const character = { characterId: 'test-fox', name: 'Fox', skills: [{ id: 'a', name: 'A', effects: [] }, { id: 'b', name: 'B', effects: [] }] };
    character.skills[0].effects.push(SL.BY_ID.gainStack.create({ name: 'Fury', max: 4 }, SL.contextFor(character, character.skills[0])));
    character.skills[1].effects.push(SL.BY_ID.gainStack.create({ name: 'Fury', max: 9 }, SL.contextFor(character, character.skills[1])));
    const [first, second] = character.skills.map((skill) => skill.effects[0]);
    assert.equal(second.statusId, first.statusId);
    assert.equal(second.metadata.stackMax, 4, 'it keeps the existing limit');
    assert.equal(SL.readEffect(second).sentence, 'gainStack');
});

test('editor: health checks and "use up all stacks" read back as lines', () => {
    const line = { type: 'damage', amount: 35, scope: 'target' };
    SL.setCondition(line, 'target-atMost', 50);
    assert.deepEqual(line.condition, { scope: 'target', sourceCurrentHpAtMost: 50 });
    assert.deepEqual(SL.readEffect(line).condition, { id: 'target-atMost', health: 50 });
    SL.setCondition(line, 'self-above', 30);
    assert.deepEqual(line.condition, { scope: 'self', sourceCurrentHpAtLeast: 31 });
    assert.deepEqual(SL.readEffect(line).condition, { id: 'self-above', health: 30 });
    SL.setCondition(line, '', 0);
    assert.equal(line.condition, undefined);
    assert.equal(SL.readEffect({ ...line, condition: { all: [] } }), null, 'other conditions stay special');

    const spend = SL.BY_ID.spendStacks.create({ stack: 'x_stacks|fury' });
    assert.deepEqual(SL.readEffect(spend), { sentence: 'spendStacks', values: { stack: 'x_stacks|fury' } });
});
