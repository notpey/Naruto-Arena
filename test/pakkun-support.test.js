// Engine support added for Pakkun, usable by any character:
//   - status setting partialStunsBecomeFull (Tracking Dog's mark)
//   - rule event skillCountered (Pakkun Bite's "if this skill is countered, heal")
//   - editor catalog entries for cannotBeStunned, stunImmune and partialStunsBecomeFull
//   - the test bench reporting skills blocked by a partial stun
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const V = require('../character-rules-vocab');
const { RULE_EVENTS } = require('../characterRules');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');
const { runTestBench } = require('../services/testBench');

const clone = (value) => structuredClone(value);
const byId = (id) => live.find((character) => character.characterId === id);
const end = { do: 'endTurn' };
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId, ...(target ? { target } : {}) });
const unitAt = (frame, side, slot) => frame.units.find((unit) => unit.side === side && unit.slot === slot);
const hasStatus = (frame, side, slot, id) => unitAt(frame, side, slot).statuses.some((status) => status.id === id);

const mark = { statusId: 'test_tracked', duration: 99, metadata: { harmful: true, partialStunsBecomeFull: true } };
const partialStun = { harmful: true, cannotUseSkillClasses: ['Strategic'], tooltipText: 'No Strategic skills.' };

test('partialStunsBecomeFull: a partial stun on a marked unit locks every skill', () => {
    const state = { statuses: [], cooldowns: {} };
    battle.applyStatus({ targetState: state, ...mark, sourceSkillId: null });
    battle.applyStatus({ targetState: state, statusId: 'test_partial', duration: 1, sourceSkillId: null, metadata: partialStun });
    const stun = state.statuses.find((status) => status.id === 'test_partial');
    assert.equal(stun.metadata.cannotUseSkills, true);
    assert.match(stun.metadata.tooltipText, /^No Strategic skills\. This stun became a full stun/);
    assert.equal(battle.isActorUnableToUseSkills(state), true);
});

test('partialStunsBecomeFull: unmarked units, helpful statuses and full stuns are left alone', () => {
    const plain = { statuses: [], cooldowns: {} };
    battle.applyStatus({ targetState: plain, statusId: 'test_partial', duration: 1, sourceSkillId: null, metadata: partialStun });
    assert.equal(plain.statuses[0].metadata.cannotUseSkills, undefined);

    const marked = { statuses: [], cooldowns: {} };
    battle.applyStatus({ targetState: marked, ...mark, sourceSkillId: null });
    battle.applyStatus({ targetState: marked, statusId: 'test_helpful', duration: 1, sourceSkillId: null,
        metadata: { helpful: true, cannotUseSkillClasses: ['Strategic'] } });
    assert.equal(marked.statuses.find((status) => status.id === 'test_helpful').metadata.cannotUseSkills, undefined);
});

test('partialStunsBecomeFull: a skill\'s partial stun becomes full on a marked enemy (real match flow)', () => {
    // Naruto's Uzumaki Naruto Combo also stuns the target's Strategic skills for 1 turn.
    const naruto = clone(byId('uzumaki-naruto'));
    const combo = naruto.skills.find((skill) => skill.id === 'uzumaki-naruto-uzumaki-naruto-combo');
    combo.effects = [{ type: 'damage', amount: 10, scope: 'target' },
        { type: 'apply_status', statusId: 'test_partial', duration: 1, scope: 'target', metadata: partialStun }];
    const sasuke = clone(byId('uchiha-sasuke'));
    sasuke.startStatuses = [...(sasuke.startStatuses || []), mark];
    const roster = live.map((entry) => (entry.characterId === 'uchiha-sasuke' ? sasuke : entry));
    const steps = [cast('p1', 0, combo.id, { side: 'p2', slot: 0 }), end, cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', { side: 'p1', slot: 0 })];
    const result = runTestBench({ roster, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ['uchiha-sasuke', 'aburame-shino', 'nara-shikamaru'], steps });
    assert.equal(result.ok, true, result.error);
    assert.match(result.frames.at(-1).note, /is stunned and can't act/);

    // Without the mark the same stun stays partial: his Physical skill still works.
    const unmarked = runTestBench({ roster: live, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ['uchiha-sasuke', 'aburame-shino', 'nara-shikamaru'], steps });
    assert.equal(unmarked.frames.at(-1).note, '');
});

test('test bench: a skill blocked by a partial stun says so', () => {
    const naruto = clone(byId('uzumaki-naruto'));
    const combo = naruto.skills.find((skill) => skill.id === 'uzumaki-naruto-uzumaki-naruto-combo');
    combo.effects = [{ type: 'apply_status', statusId: 'test_partial', duration: 1, scope: 'target', metadata: partialStun }];
    const result = runTestBench({ roster: live, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ['uchiha-sasuke', 'aburame-shino', 'nara-shikamaru'],
        steps: [cast('p1', 0, combo.id, { side: 'p2', slot: 0 }), end, cast('p2', 0, 'uchiha-sasuke-sasuke-evasion')] });
    assert.match(result.frames.at(-1).note, /Sasuke Evasion is stunned/);
    assert.equal(hasStatus(result.frames.at(-1), 'p2', 0, 'uchiha_sasuke_sasuke_evasion'), false);
});

// Tsuchi Kin's Illusion Bell Needles counters the next harmful skill used on her.
const counteredSetup = (withLink) => {
    const naruto = clone(byId('uzumaki-naruto'));
    const combo = naruto.skills.find((skill) => skill.id === 'uzumaki-naruto-uzumaki-naruto-combo');
    const clones = naruto.skills.find((skill) => skill.id === 'uzumaki-naruto-shadow-clones');
    naruto.passive.rules = [{ when: { event: 'skillCountered', skillIds: [combo.id] }, do: [{ type: 'heal', amount: 10, on: 'owner' }] }];
    // Shadow Clones links Sakura: her status heals her when the caster's Combo is countered.
    clones.target = 'single-ally';
    clones.effects = [{ type: 'apply_status', statusId: 'test_link', duration: 4, scope: 'target', metadata: { helpful: true,
        rules: [{ when: { event: 'skillCountered', whose: 'caster', skillIds: [combo.id] }, do: [{ type: 'heal', amount: 10, on: 'owner' }] }] } }];
    const steps = [{ do: 'setHealth', side: 'p1', slot: 0, hp: 50 }, { do: 'setHealth', side: 'p1', slot: 1, hp: 50 },
        ...(withLink ? [cast('p1', 0, clones.id, { side: 'p1', slot: 1 })] : []), end,
        cast('p2', 0, 'tsuchi-kin-illusion-bell-needles'), end, cast('p1', 0, combo.id, { side: 'p2', slot: 0 })];
    return runTestBench({ roster: live, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ['tsuchi-kin', 'aburame-shino', 'nara-shikamaru'], steps });
};

test('skillCountered: the holder\'s countered skill fires its rule; the caster\'s fires on the linked ally', () => {
    const alone = counteredSetup(false);
    assert.equal(alone.ok, true, alone.error);
    const last = alone.frames.at(-1);
    assert.equal(unitAt(last, 'p1', 0).hp, 60);
    assert.equal(unitAt(last, 'p1', 1).hp, 50);
    assert.equal(unitAt(last, 'p2', 0).hp, 100, 'the countered skill did nothing');

    const linked = counteredSetup(true).frames.at(-1);
    assert.equal(unitAt(linked, 'p1', 0).hp, 60);
    assert.equal(unitAt(linked, 'p1', 1).hp, 60);
});

test('skillCountered: in the vocabulary, read back as a sentence, and checked', () => {
    assert.ok(RULE_EVENTS.includes('skillCountered'));
    assert.ok(V.EVENTS.some((event) => event.id === 'skillCountered'));
    const names = { skillName: (id) => ({ bite: 'Pakkun Bite' })[id] || id, statusName: (id) => id };
    assert.equal(V.describeRule({ when: { event: 'skillCountered', skillIds: ['bite'] }, do: [{ type: 'heal', amount: 10 }] }, names),
        "When an enemy counters the holder's Pakkun Bite: heal the holder for 10.");
    assert.equal(V.describeRule({ when: { event: 'skillCountered', whose: 'caster' }, do: [{ type: 'heal', amount: 10 }] }, names),
        "When an enemy counters a skill of the caster: heal the holder for 10.");
    assert.deepEqual(V.checkRules([{ when: { event: 'skillCountered' }, do: [{ type: 'heal', amount: 10 }] }], { isPassive: true }), []);
});

test('editor catalog lists the stun settings, so Checks accepts them', () => {
    const catalog = getBuilderCatalog(live);
    ['cannotBeStunned', 'stunImmune', 'partialStunsBecomeFull'].forEach((key) => assert.ok(catalog.statusSettings[key], key));
    const character = clone(byId('uzumaki-naruto'));
    character.startStatuses = [{ statusId: 'test_stuns', duration: 99,
        metadata: { helpful: true, cannotBeStunned: true, stunImmune: true, partialStunsBecomeFull: true } }];
    const unknown = checkCharacter(character, { catalog, roster: live }).filter((issue) => /isn't a status setting/.test(issue.message));
    assert.deepEqual(unknown, []);
});

// ---------------------------------------------------------------- Pakkun himself (roster data)
const pakkunBench = (enemies, steps, allies = ['pakkun', 'uzumaki-naruto', 'haruno-sakura']) => {
    const result = runTestBench({ roster: live, character: byId('pakkun'), allies, enemies, steps });
    assert.equal(result.ok, true, result.error);
    return result.frames;
};
const BITE = 'pakkun-pakkun-bite';

test('Pakkun Bite: an ally damaging the bitten enemy stuns their Strategic skills; a tracked enemy is fully stunned', () => {
    const enemies = ['uchiha-sasuke', 'inuzuka-kiba', 'aburame-shino'];
    const followUp = [cast('p1', 0, BITE, { side: 'p2', slot: 0 }), cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', { side: 'p2', slot: 0 }), end];
    const partial = pakkunBench(enemies, [...followUp, cast('p2', 0, 'uchiha-sasuke-sasuke-evasion')]);
    assert.match(partial.at(-1).note, /Sasuke Evasion is stunned/);
    const tracked = pakkunBench(enemies, [end, cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', { side: 'p1', slot: 0 }), end,
        ...followUp, cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', { side: 'p1', slot: 1 })]);
    assert.match(tracked.at(-1).note, /is stunned and can't act/);
    // Bite alone leaves no stun behind.
    const alone = pakkunBench(enemies, [cast('p1', 0, BITE, { side: 'p2', slot: 0 }), end, end]);
    assert.equal(alone.at(-1).units.find((u) => u.side === 'p2' && u.slot === 0).statuses.some((s) => /pakkun/.test(s.id)), false);
});

test('Guardian Dog: Pakkun is invulnerable, his skills turn to the linked ally, and it ends if the ally dies', () => {
    const frames = pakkunBench(['uchiha-sasuke', 'gaara-of-the-desert', 'aburame-shino'], [
        { do: 'setHealth', side: 'p1', slot: 1, hp: 50 },
        cast('p1', 0, 'pakkun-guardian-dog', { side: 'p1', slot: 1 }), end,
        cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', { side: 'p1', slot: 0 }), end,
        cast('p1', 0, 'pakkun-supersoft-paw', { side: 'p1', slot: 1 }), end, end,
        cast('p1', 0, 'pakkun-aggressive-genjutsu-dispel', { side: 'p1', slot: 1 }), end,
        cast('p2', 1, 'gaara-of-the-desert-sand-binding-coffin', { side: 'p1', slot: 1 }), end,
        cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', { side: 'p2', slot: 0 }),
        { do: 'setHealth', side: 'p1', slot: 1, hp: 1 }, end,
        cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', { side: 'p1', slot: 1 })]);
    const at = (label) => frames.find((frame) => frame.step.startsWith(label));
    assert.match(at('Uchiha Sasuke uses Shadow Shuriken').note, /can't target Pakkun/);
    assert.equal(unitAt(at('Pakkun uses Supersoft Paw'), 'p1', 1).hp, 70, 'Paw heals the linked ally 20');
    assert.equal(frames.find((frame) => frame.step.startsWith('Uzumaki Naruto uses')).note, '', 'the linked ally shrugs off the stun');
    const last = frames.at(-1);
    assert.equal(unitAt(last, 'p1', 1).alive, false);
    assert.equal(hasStatus(last, 'p1', 0, 'pakkun_guardian_dog'), false);
});

test('Pakkun Bite countered: Pakkun heals 10, and so does his linked ally', () => {
    const steps = (link) => [{ do: 'setHealth', side: 'p1', slot: 0, hp: 50 }, { do: 'setHealth', side: 'p1', slot: 1, hp: 50 },
        ...(link ? [cast('p1', 0, 'pakkun-guardian-dog', { side: 'p1', slot: 1 })] : []), end,
        cast('p2', 0, 'tsuchi-kin-illusion-bell-needles'), end, cast('p1', 0, BITE, { side: 'p2', slot: 0 })];
    const alone = pakkunBench(['tsuchi-kin', 'uchiha-sasuke', 'aburame-shino'], steps(false)).at(-1);
    assert.deepEqual([unitAt(alone, 'p1', 0).hp, unitAt(alone, 'p1', 1).hp, unitAt(alone, 'p2', 0).hp], [60, 50, 100]);
    const linked = pakkunBench(['tsuchi-kin', 'uchiha-sasuke', 'aburame-shino'], steps(true)).at(-1);
    assert.deepEqual([unitAt(linked, 'p1', 0).hp, unitAt(linked, 'p1', 1).hp], [60, 60]);
});

test('Pakkun passes the editor checks', () => {
    assert.deepEqual(checkCharacter(byId('pakkun'), { catalog: getBuilderCatalog(live), roster: live }), []);
});

test('Guardian Dog: Pakkun Bite costs 1 less random chakra, and skill cost increases still apply', () => {
    const pakkun = byId('pakkun');
    const bite = pakkun.skills.find((skill) => skill.id === BITE);
    const guardian = pakkun.skills.find((skill) => skill.id === 'pakkun-guardian-dog').effects.find((effect) => effect.statusId === 'pakkun_guardian_dog');
    const state = { statuses: [], cooldowns: {} };
    battle.applyStatus({ targetState: state, statusId: guardian.statusId, duration: 4, sourceSkillId: null, metadata: guardian.metadata });
    assert.equal(battle.computeEffectiveEnergyCost({ skill: bite, actorState: state }).requiredRandom, 0);
    battle.applyStatus({ targetState: state, statusId: 'test_tax', duration: 2, sourceSkillId: null, metadata: { harmful: true, randomCostIncrease: 1 } });
    assert.equal(battle.computeEffectiveEnergyCost({ skill: bite, actorState: state }).requiredRandom, 1);
});

test('deploy migration: Guardian Dog\'s Bite cost becomes a 1 random discount, nothing else changes', async () => {
    const server = require('../server.js');
    const asLive = clone(byId('pakkun'));
    const status = asLive.skills.find((skill) => skill.id === 'pakkun-guardian-dog').effects.find((effect) => effect.statusId === 'pakkun_guardian_dog');
    delete status.metadata.randomCostReductionForSkillIds;
    status.metadata.skillCostOverridesBySkillId = { [BITE]: { energy: [] } };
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
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'pakkun');
        const expected = clone(byId('pakkun'));
        expected.skills[0].skilldescription = 'Edited in the ACP.';
        assert.deepEqual(loaded.skills, expected.skills);
        assert.ok(store.get('character_migrations')['completed.pakkun-guardian-bite-cost-2026-12-05']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});
