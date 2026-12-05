const { test } = require('node:test');
const assert = require('node:assert/strict');
// The pre-rework Sasuke kit is kept as a test-only sparring partner for these older tests.
const characters = [...require('../data/characters'), require('./fixtures/legacy-sasuke-dummy'),
    require('./fixtures/legacy-naruto-dummy')];
const { buildMatchPayloadForUser } = require('../server');
const {
    buildInitialBoard,
    resolveEffectiveSkill,
    resolvePendingTurnSkills,
    computeEffectiveEnergyCost,
    tickStatusesForTurnEnd,
    applyHealToUnit,
} = require('../battleLogic');

const index = (id) => characters.findIndex((character) => character.characterId === id);
const fullPool = () => ({ taijutsu: 10, ninjutsu: 10, bloodline: 10, genjutsu: 10 });
const makeMatch = (p1, p2) => {
    const players = [{ username: 'p1', team: p1 }, { username: 'p2', team: p2 }];
    const match = {
        players, board: buildInitialBoard(players, characters),
        chakraPools: { p1: fullPool(), p2: fullPool() },
        economy: { turnCounts: { p1: 0, p2: 0 } }, pendingTurns: {},
    };
    Object.entries(match.board).forEach(([username, units]) =>
        units.forEach((unit) => { unit.username = username; }));
    return match;
};
const cast = (match, username, slot, skillIndex, target, roster = characters) => {
    match.pendingTurns[username] = {
        queueOrder: [slot],
        queuedByActorSlot: {
            [slot]: { skillIndex, targetSelection: target ? [{ username: target[0], slot: target[1] }] : [] },
        },
    };
    resolvePendingTurnSkills({ match, actingUsername: username, characters: roster });
};
const status = (match, username, slot, id) =>
    match.board[username][slot].state.statuses.find((entry) => entry.id === id);

test('Kakashi and Iruka have four active skills and separate permanent passives', () => {
    const match = makeMatch([index('hatake-kakashi'), index('umino-iruka')], [index('uzumaki-naruto')]);
    const kakashi = characters[index('hatake-kakashi')];
    const iruka = characters[index('umino-iruka')];
    assert.deepEqual(kakashi.skills.slice(0, 4).map((skill) => skill.name),
        ['Sharingan Insight', 'Nin-Dogs Summoning', 'Earth Style: Headhunter Jutsu', 'Defender']);
    assert.equal(kakashi.skills[4].name, 'Raikiri');
    assert.equal(kakashi.skills[4].hiddenFromSelectionViewer, true);
    cast(match, 'p1', 0, 4, ['p2', 0]);
    assert.equal(match.board.p2[0].hp, 100, 'Raikiri cannot be cast directly from its alternate index');
    assert.deepEqual(iruka.skills.map((skill) => skill.name),
        ['Shuriken Throw', 'Sacrifice', 'Sealed Bomb Square Release', 'Kunai Parry']);
    assert.equal(status(match, 'p1', 0, 'hatake_kakashi_copy_ninja').metadata.passive, true);
    assert.equal(status(match, 'p1', 1, 'umino_iruka_beloved_sensei').metadata.passive, true);
});

test('Kakashi prepares Raikiri from either skill with the right cost and 45 piercing damage', () => {
    for (const [slot, expectedCost, expectedStun] of [
        [1, { ninjutsu: 1, random: 1 }, 'kakashi_nin_dogs_stun'],
        [2, { taijutsu: 1, random: 1 }, 'kakashi_headhunter_stun'],
    ]) {
        const match = makeMatch([index('hatake-kakashi')], [index('test-naruto-dummy')]);
        cast(match, 'p1', 0, slot, ['p2', 0]);
        assert.equal(match.board.p2[0].hp, 80);
        assert.ok(status(match, 'p2', 0, expectedStun));
        const ready = resolveEffectiveSkill({
            characters, rosterIndex: index('hatake-kakashi'),
            skillIndex: slot, actorState: match.board.p1[0].state,
        });
        assert.equal(ready.id, 'hatake-kakashi-raikiri');
        assert.deepEqual(ready.classes, ['Chakra', 'Instant']);
        const cost = computeEffectiveEnergyCost({ skill: ready, actorState: match.board.p1[0].state });
        assert.equal(cost.reservedSpecific.ninjutsu, expectedCost.ninjutsu || 0);
        assert.equal(cost.reservedSpecific.taijutsu, expectedCost.taijutsu || 0);
        assert.equal(cost.requiredRandom, 1);
        tickStatusesForTurnEnd({ match, endingUsername: 'p1' });
        tickStatusesForTurnEnd({ match, endingUsername: 'p2' });
        cast(match, 'p1', 0, slot, ['p2', 0]);
        assert.equal(match.board.p2[0].hp, 55, 'Naruto awakens when Raikiri leaves him below 40 health');
        tickStatusesForTurnEnd({ match, endingUsername: 'p1' });
        assert.equal(resolveEffectiveSkill({
            characters, rosterIndex: index('hatake-kakashi'),
            skillIndex: slot, actorState: match.board.p1[0].state,
        }).id, characters[index('hatake-kakashi')].skills[slot].id);
    }
});

test('Sharingan Insight reveals hidden traps and copies only eligible countered skills for one turn', () => {
    const match = makeMatch([index('hatake-kakashi')], [index('umino-iruka'), index('test-naruto-dummy')]);
    cast(match, 'p2', 0, 2, ['p1', 0]);
    assert.equal(buildMatchPayloadForUser(match, 'p1').board.p1[0].state.statuses
        .some((entry) => entry.id === 'iruka_sealed_bomb_trap'), false);
    cast(match, 'p1', 0, 0);
    assert.equal(buildMatchPayloadForUser(match, 'p2').board.p1[0].state.statuses
        .some((entry) => entry.id === 'kakashi_sharingan_insight'), false);
    assert.equal(buildMatchPayloadForUser(match, 'p2').board.p1[0].state.statuses
        .some((entry) => entry.id === 'kakashi_sharingan_reveal'), false);
    assert.equal(buildMatchPayloadForUser(match, 'p1').board.p1[0].state.statuses
        .some((entry) => entry.id === 'kakashi_sharingan_insight'), true);
    assert.equal(buildMatchPayloadForUser(match, 'p1').board.p1[0].state.statuses
        .some((entry) => entry.id === 'kakashi_sharingan_reveal'), true);
    assert.equal(buildMatchPayloadForUser(match, 'p1').board.p1[0].state.statuses
        .some((entry) => entry.id === 'iruka_sealed_bomb_trap'), true);
    cast(match, 'p2', 1, 0, ['p1', 0]);
    assert.equal(match.board.p1[0].hp, 100);
    assert.equal(status(match, 'p1', 0, 'kakashi_sharingan_insight'), undefined);
    assert.ok(status(match, 'p1', 0, 'kakashi_sharingan_reveal'));
    const copied = resolveEffectiveSkill({
        characters, rosterIndex: index('hatake-kakashi'),
        skillIndex: 0, actorState: match.board.p1[0].state,
    });
    assert.equal(copied.id, 'test-naruto-dummy-shadow-clone-assault');
    assert.equal(computeEffectiveEnergyCost({ skill: copied, actorState: match.board.p1[0].state }).requiredRandom, 1);
    tickStatusesForTurnEnd({ match, endingUsername: 'p2' });
    tickStatusesForTurnEnd({ match, endingUsername: 'p1' });
    assert.equal(status(match, 'p1', 0, 'hatake-kakashi-sharingan-counter_copied_skill'), undefined);
});

test('Copy Ninja still counters Unique and preparation skills without copying them', () => {
    for (const blockedSkill of [
        { classes: ['Physical', 'Instant', 'Unique'] },
        { classes: ['Physical', 'Instant'], requiresPreparation: true },
    ]) {
        const match = makeMatch([index('hatake-kakashi')], [index('uzumaki-naruto')]);
        const roster = characters.slice();
        const naruto = characters[index('uzumaki-naruto')];
        roster[index('uzumaki-naruto')] = {
            ...naruto,
            skills: [{ ...naruto.skills[0], ...blockedSkill }, ...naruto.skills.slice(1)],
        };
        cast(match, 'p1', 0, 0);
        cast(match, 'p2', 0, 0, ['p1', 0], roster);
        assert.equal(match.board.p1[0].hp, 100);
        assert.equal(status(match, 'p1', 0, 'hatake-kakashi-sharingan-counter_copied_skill'), undefined);
    }
});

test('Designated Unique skills carry the Unique class and Copy Ninja does not copy them', () => {
    const uniqueSkills = {
        'inuzuka-kiba': ['inuzuka-kiba-dynamic-air-marking'],
        'akimichi-chouji': ['akimichi-chouji-butterfly-finale', 'akimichi-chouji-butterfly-reflexes'],
        'yamanaka-ino': ['yamanaka-ino-forced-betrayal'],
        'rock-lee': ['rock-lee-final-lotus'],
        'shiore-orochimaru': ['shiore-orochimaru-cursed-seal-bite'],
        'mitarashi-anko': ['mitarashi-anko-twin-snakes-mutual-death'],
        'hatake-kakashi': ['hatake-kakashi-sharingan-counter'],
    };
    for (const [characterId, skillIds] of Object.entries(uniqueSkills)) {
        const character = characters[index(characterId)];
        for (const skillId of skillIds) {
            const skill = [...character.skills, ...(character.alternateSkills || [])]
                .find((entry) => entry.id === skillId);
            assert.ok(skill?.classes.includes('Unique'), `${skillId} should be Unique`);
        }
    }

    const orochimaru = characters[index('shiore-orochimaru')];
    const biteIndex = orochimaru.skills.findIndex((skill) => skill.id === 'shiore-orochimaru-cursed-seal-bite');
    const match = makeMatch([index('hatake-kakashi')], [index('shiore-orochimaru')]);
    cast(match, 'p1', 0, 0);
    cast(match, 'p2', 0, biteIndex, ['p1', 0]);
    assert.equal(match.board.p1[0].hp, 100);
    assert.equal(status(match, 'p1', 0, 'kakashi_sharingan_insight'), undefined);
    assert.equal(status(match, 'p1', 0, 'hatake-kakashi-sharingan-counter_copied_skill'), undefined);
});

test('Beloved Sensei grants allied Konoha Genin 10 maximum health and healing respects it', () => {
    const match = makeMatch([index('umino-iruka'), index('uzumaki-naruto'), index('hatake-kakashi')],
        [index('uchiha-sasuke')]);
    assert.equal(match.board.p1[0].hpCap, 100);
    assert.equal(match.board.p1[1].hpCap, 110);
    assert.equal(match.board.p1[1].hp, 110);
    assert.equal(match.board.p1[2].hpCap, 100);
    assert.equal(match.board.p2[0].hpCap, 100);
    assert.equal(buildMatchPayloadForUser(match, 'p1').board.p1[1].hpCap, 110);
    assert.equal(characters[index('uzumaki-naruto')].tags.includes('konoha-genin'), true);
    assert.equal(characters[index('hatake-kakashi')].tags?.includes('konoha-genin') || false, false);
    match.board.p1[1].hp = 90;
    assert.equal(applyHealToUnit(match.board.p1[1], 30), 20);
    assert.equal(match.board.p1[1].hp, 110);
});

test('Shuriken Throw gains 15 damage at 50 HP and the protection skills use their intended targets', () => {
    const match = makeMatch([index('umino-iruka'), index('uzumaki-naruto')], [index('uchiha-sasuke')]);
    cast(match, 'p1', 0, 0, ['p2', 0]);
    assert.equal(match.board.p2[0].hp, 85);
    assert.equal(match.board.p1[0].state.cooldowns['umino-iruka-shuriken-throw'] || 0, 0, 'no cooldown');
    const wounded = makeMatch([index('umino-iruka')], [index('uchiha-sasuke')]);
    wounded.board.p1[0].hp = 50;
    cast(wounded, 'p1', 0, 0, ['p2', 0]);
    assert.equal(wounded.board.p2[0].hp, 70);
    cast(match, 'p1', 0, 1, ['p1', 1]);
    assert.equal(status(match, 'p1', 1, 'invulnerable').metadata.invulnerable, true);
    cast(match, 'p1', 0, 3, ['p1', 0]);
    assert.equal(status(match, 'p1', 0, 'invulnerable').metadata.invulnerable, true);
});

test('Sealed Bomb Square triggers on damaging skills, deals 20 affliction, and stuns at 50 HP', () => {
    const match = makeMatch([index('umino-iruka')], [index('test-sasuke-dummy')]);
    cast(match, 'p1', 0, 2, ['p2', 0]);
    assert.equal(status(match, 'p2', 0, 'iruka_sealed_bomb_trap').remainingTurns, 1);
    cast(match, 'p2', 0, 1, ['p1', 0]);
    assert.equal(match.board.p2[0].hp, 80);
    assert.equal(match.board.p1[0].hp, 80);
    assert.equal(status(match, 'p2', 0, 'iruka_sealed_bomb_trap'), undefined);
    assert.equal(status(match, 'p2', 0, 'iruka_sealed_bomb_stun'), undefined);

    const low = makeMatch([index('umino-iruka')], [index('test-sasuke-dummy')]);
    low.board.p2[0].hp = 70;
    cast(low, 'p1', 0, 2, ['p2', 0]);
    cast(low, 'p2', 0, 1, ['p1', 0]);
    assert.equal(low.board.p2[0].hp, 50);
    assert.ok(status(low, 'p2', 0, 'iruka_sealed_bomb_stun'));
});

test('Sealed Bomb Square respects invulnerability without cancelling the triggering skill', () => {
    const match = makeMatch([index('umino-iruka')], [index('test-sasuke-dummy')]);
    cast(match, 'p1', 0, 2, ['p2', 0]);
    match.board.p2[0].state.statuses.push({
        id: 'test_invulnerability', remainingTurns: 1,
        metadata: { helpful: true, invulnerable: true, invulnerableToAffliction: true },
    });
    cast(match, 'p2', 0, 1, ['p1', 0]);
    assert.equal(match.board.p2[0].hp, 100);
    assert.equal(status(match, 'p2', 0, 'iruka_sealed_bomb_trap'), undefined);
    assert.equal(match.board.p1[0].hp, 80);
});
