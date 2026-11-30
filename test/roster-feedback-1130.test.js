// Nov 30 (later): the effects the new characters' kits describe, played on the test bench with the
// code roster (which carries the migration's changes).
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const { applyRosterFeedback1130, ROSTER_FEEDBACK_1130_CHARACTER_IDS } = require('../services/rosterFeedback1130');
const { runTestBench } = require('../services/testBench');

const byId = (id) => live.find((character) => character.characterId === id);
const ENEMIES = ['inuzuka-kiba', 'rock-lee', 'aburame-shino'];
const END = { do: 'endTurn' };
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId, ...(target ? { target } : {}) });
const garouga = byId('inuzuka-kiba').skills.find((skill) => skill.name === 'Garouga').id;
const leeHit = byId('rock-lee').skills.find((skill) => skill.name === 'High Speed Taijutsu').id;
// The bench can't open alternate skills: put the alternate in the slot of the skill it replaces.
const withAlternate = (id, slotSkillId, alternateId) => {
    const character = structuredClone(byId(id));
    const index = character.skills.findIndex((skill) => skill.id === slotSkillId);
    character.skills[index] = { ...character.skills.find((skill) => skill.id === alternateId), hiddenFromSelectionViewer: false };
    return character;
};
const play = (character, steps, allies = [character.characterId, 'haruno-sakura', 'uchiha-sasuke'], enemies = ENEMIES) => {
    const result = runTestBench({ roster: live.map((entry) => (entry.characterId === character.characterId ? character : entry)),
        character, allies, enemies, steps });
    assert.ok(result.ok, result.error);
    return result.frames;
};
const unit = (frame, side, slot) => frame.units.find((entry) => entry.side === side && entry.slot === slot);
const last = (frames) => frames[frames.length - 1];
const has = (frame, side, slot, pattern) => unit(frame, side, slot).statuses.some((status) => pattern.test(status.id));

test('roster feedback: running the migration again changes nothing', () => {
    ROSTER_FEEDBACK_1130_CHARACTER_IDS.forEach((id) => assert.deepEqual(applyRosterFeedback1130(structuredClone(byId(id))), byId(id), id));
});

test('roster feedback: Jiraiya\'s Toad Mouth Bind makes an ally hit by a Physical skill invulnerable', () => {
    const frames = play(byId('jiraiya-2'), [cast('p1', 0, 'jiraiya-2-summoning-toad-mouth-bind', { side: 'p1', slot: 0 }), END,
        cast('p2', 1, leeHit, { side: 'p1', slot: 1 })]);
    assert.ok(has(last(frames), 'p1', 1, /toad_mouth_bind_invulnerable/));
});

test('roster feedback: Kidōmaru\'s spiders trap random enemies each turn; Terrible Split hits trapped enemies harder and refreshes on a kill', () => {
    const summon = play(byId('kidomaru'), [cast('p1', 0, 'kidomaru-summoning-kyodaigumo'), END, END, END]);
    const placed = [0, 1, 2].flatMap((slot) => unit(last(summon), 'p2', slot).statuses.map((status) => status.id));
    assert.ok(placed.includes('kidomaru_kyodaigumo_tangled_trap') && placed.includes('kidomaru_kyodaigumo_golden_kunai_trap'));

    const kit = withAlternate('kidomaru', 'kidomaru-golden-boomerangs', 'kidomaru-spider-war-bow-terrible-split');
    const golden = withAlternate('kidomaru', 'kidomaru-tangled-trap', 'kidomaru-golden-kunai-trap');
    kit.skills[2] = golden.skills[2];
    const split = 'kidomaru-spider-war-bow-terrible-split';
    const frames = play(kit, [cast('p1', 0, 'kidomaru-golden-kunai-trap', { side: 'p2', slot: 0 }), END,
        cast('p2', 0, garouga, { side: 'p1', slot: 1 }), END, cast('p1', 0, split, { side: 'p2', slot: 0 })]);
    assert.equal(unit(last(frames), 'p2', 0).hp, 100 - 20 - 45 - 10, 'trap damage, then 45 + 10');
    const kill = play(kit, [{ do: 'setHealth', side: 'p2', slot: 1, hp: 10 }, cast('p1', 0, split, { side: 'p2', slot: 1 })]);
    assert.deepEqual(unit(last(kill), 'p1', 0).cooldowns, [], 'a kill refreshes its cooldown');
});

test('roster feedback: Kimimaro\'s Harden Bones adds up, Camellia blocks Physical skills, Seedling Fern stuns whoever it counters', () => {
    const kimimaro = structuredClone(byId('kimimaro'));
    kimimaro.skills.find((skill) => skill.id === 'kimimaro-harden-bones').cooldown = 0;
    const bones = play(kimimaro, [cast('p1', 0, 'kimimaro-harden-bones'), END, END, cast('p1', 0, 'kimimaro-harden-bones')]);
    assert.ok(unit(last(bones), 'p1', 0).statuses.some((status) => status.text === 'This character deals 10 additional damage.'));

    const camellia = play(byId('kimimaro'), [cast('p1', 0, 'kimimaro-dance-of-the-camellia'), END, END, END, cast('p2', 1, leeHit, { side: 'p1', slot: 0 })]);
    assert.match(last(camellia).note, /can't target Kimimaro/);

    const fern = play(withAlternate('kimimaro', 'kimimaro-dance-of-the-camellia', 'kimimaro-dance-of-the-seedling-fern'), [
        cast('p1', 0, 'kimimaro-dance-of-the-seedling-fern'), END, cast('p2', 0, garouga, { side: 'p1', slot: 0 }), cast('p2', 1, leeHit, { side: 'p1', slot: 0 })]);
    assert.ok(has(last(fern), 'p2', 0, /counter_stun/) && has(last(fern), 'p2', 1, /counter_stun/), 'every Physical attacker is stunned');
});

test('roster feedback: Sandaime\'s Enma hits back and survives his first death; Dead Demon can\'t be removed or ignored', () => {
    const frames = play(byId('sandaime-hokage'), [cast('p1', 0, 'sandaime-hokage-summoning-enma'), END, cast('p2', 0, garouga, { side: 'p1', slot: 0 }),
        { do: 'setHealth', side: 'p1', slot: 0, hp: 5 }, cast('p2', 1, leeHit, { side: 'p1', slot: 0 }), END, END,
        { do: 'setHealth', side: 'p1', slot: 0, hp: 5 }, cast('p2', 0, garouga, { side: 'p1', slot: 0 })]);
    assert.equal(unit(frames[3], 'p2', 0).hp, 95, 'Kiba takes 5 for attacking');
    assert.equal(unit(frames[5], 'p1', 0).hp, 20, 'the first lethal hit leaves him at 20');
    assert.equal(unit(last(frames), 'p1', 0).hp, 0, 'the second one kills him');
    const seal = byId('sandaime-hokage').skills.find((skill) => skill.id === 'sandaime-hokage-dead-demon-consuming-seal');
    assert.ok(seal.effects.every((effect) => effect.metadata.cannotBeRemoved));
});

test('roster feedback: Kisame\'s Samehada Guard hits every Physical attacker with Samehada Slash', () => {
    const frames = play(byId('hoshigaki-kisame'), [cast('p1', 0, 'hoshigaki-kisame-samehada-guard'), END,
        cast('p2', 0, garouga, { side: 'p1', slot: 0 }), cast('p2', 1, leeHit, { side: 'p1', slot: 0 })]);
    [0, 1].forEach((slot) => {
        assert.equal(unit(last(frames), 'p2', slot).hp, 90);
        assert.ok(has(last(frames), 'p2', slot, /samehada_guard_bleed/));
    });
});

test('roster feedback: Jirōbō\'s prison adds 5 damage each turn after the first; Kid Gaara\'s bonus lands the following turn', () => {
    const prison = play(byId('jirobo'), [cast('p1', 0, 'jirobo-earth-prison-of-magnificent-nothingness', { side: 'p2', slot: 0 }), END, END, END, END, END]);
    assert.ok(unit(last(prison), 'p1', 0).statuses.some((status) => status.text === 'This character deals 10 additional damage.'));

    const gaara = play(byId('kid-gaara'), [cast('p1', 0, 'kid-gaara-controlled-sand-binding', { side: 'p2', slot: 0 }), END, END, END, END,
        cast('p1', 0, 'kid-gaara-dune-funeral', { side: 'p2', slot: 0 }), END, END, END]);
    assert.equal(unit(gaara[6], 'p2', 0).hp, 80, '20 now');
    assert.equal(unit(last(gaara), 'p2', 0).hp, 70, 'and 10 the following turn');
});
