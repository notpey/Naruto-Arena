// Advanced mechanics, editor side: the new sentence lines, event quests, line conditions on a status,
// "ends early" settings, the new trigger events, and the checks that explain what won't work. The
// engine side of the same mechanics is in advanced-mechanics.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../character-sentences');
const { checkCharacter } = require('../character-builder-checks');
const { getBuilderCatalog } = require('../data/builder');
const live = require('../data/characters');

const clone = (value) => JSON.parse(JSON.stringify(value));
const catalog = getBuilderCatalog(live);
const kimimaro = () => ({ characterId: 'kimimaro', name: 'Kimimaro', passive: { name: 'Cursed Seal', icon: '/i.png', description: 'Quest.' },
    skills: ['bone-sword', 'camellia', 'harden', 'ribcage'].map((id) => ({ id: `kimimaro-${id}`, name: id, skillimage: '/s.png',
        skilldescription: 'A skill.', energy: [], cooldown: 0, classes: ['Instant'], target: 'single-enemy', effects: [] }))
        .concat(['spine', 'fern', 'clematis', 'agility'].map((id) => ({ id: `kimimaro-${id}`, name: id, skillimage: '/s.png',
            skilldescription: 'A skill.', energy: [], cooldown: 0, classes: ['Instant'], target: 'single-enemy', effects: [], hiddenFromSelectionViewer: true }))) });
const issuesFor = (character) => checkCharacter(character, { catalog, roster: live });
const messages = (character) => issuesFor(character).map((issue) => `${issue.level}: ${issue.message}`);

test('an event quest with four swaps and a portrait round-trips, and shows its progress', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, { name: 'Cursed Seal' });
    const values = { goal: 'events', skills: 5, events: [{ id: 'teamInvulnerable', amount: 1 }, { id: 'teamCounters', amount: 1 }],
        heal: 0, reduction: 0, boost: 0, partialStuns: false, swapFrom: 'kimimaro-bone-sword', swapTo: 'kimimaro-spine',
        moreSwaps: [{ from: 'kimimaro-camellia', to: 'kimimaro-fern' }, { from: 'kimimaro-harden', to: 'kimimaro-clematis' },
            { from: 'kimimaro-ribcage', to: 'kimimaro-agility' }], portrait: '/assets/cs.png' };
    S.writeQuest(character.passive, values, null, ctx);
    const quest = character.passive.awakening;
    assert.equal(quest.progressGoal, 5);
    assert.deepEqual(quest.progressEvents, [
        { when: { event: 'becomesInvulnerable', whose: 'team' }, amount: 1 },
        { when: { event: 'counterSucceeds', whose: 'team' }, amount: 1 }]);
    assert.equal(Object.keys(quest.metadata.skillReplacements).length, 4);
    assert.match(quest.progressTooltipTextTemplate, /\{awakeningProgress\}\/5/);
    assert.match(quest.progressTooltipTextTemplate, /becomes invulnerable or each time Kimimaro's team counters/);
    assert.deepEqual(S.readQuest(quest), values);
    // Switching back to "uses skills" drops the progress events.
    S.writeQuest(character.passive, { ...values, goal: 'skills', events: undefined }, values, ctx);
    assert.equal(character.passive.awakening.progressEvents, undefined);
    assert.equal(character.passive.awakening.progressGoal, undefined);
    assert.equal(character.passive.awakening.afterOwnerSkillUses, 5);
    assert.equal(issuesFor(character).filter((issue) => issue.level === 'error').length, 0);
});

test('"each" quest events count per chakra or cooldown', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, { name: 'Cursed Seal' });
    S.writeQuest(character.passive, { goal: 'events', skills: 5, events: [{ id: 'teamRemovesChakra', amount: 1 }],
        heal: 0, reduction: 0, boost: 0, partialStuns: false, swapFrom: '', swapTo: '', portrait: null }, null, ctx);
    assert.deepEqual(character.passive.awakening.progressEvents, [{ when: { event: 'chakraRemoved', whose: 'team' }, amount: 1, perEventAmount: true }]);
    assert.equal(S.readQuest(character.passive.awakening).events[0].id, 'teamRemovesChakra');
});

test('a line can depend on a status, including a completed quest', () => {
    const character = kimimaro();
    S.writeQuest(character.passive, { goal: 'events', skills: 5, events: [{ id: 'teamCounters', amount: 1 }], heal: 0, reduction: 0,
        boost: 0, partialStuns: false, swapFrom: '', swapTo: '', portrait: null }, null, S.contextFor(character, { name: 'q' }));
    const ctx = S.contextFor(character, character.skills[0]);
    assert.equal(ctx.statuses[0].label, 'Cursed Seal: quest complete');
    const line = S.BY_ID.skillCost.create({ skills: ['kimimaro-camellia'], amount: 1, direction: 'less', turns: 1 }, ctx);
    S.setCondition(line, 'self-has', 0, ctx.statuses[0].id);
    assert.deepEqual(line.condition, { scope: 'self', statusId: character.passive.awakening.statusId });
    const found = S.readEffect(line);
    assert.equal(found.sentence, 'skillCost');
    assert.deepEqual(found.condition, { id: 'self-has', status: character.passive.awakening.statusId });
    character.skills[0].effects.push(line);
    assert.equal(S.describeSkill(character.skills[0], character),
        'If Kimimaro has Cursed Seal: quest complete, camellia costs 1 less random chakra for 1 turn.');
    S.setCondition(line, 'self-lacks', 0, character.passive.awakening.statusId);
    assert.deepEqual(line.condition, { scope: 'self', missingStatusId: character.passive.awakening.statusId });
});

test('"ends early" settings keep a line a sentence and survive editing', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, character.skills[2]);
    const line = S.BY_ID.weaken.create({ who: 'target', amount: 10, turns: 99 }, ctx);
    line.metadata.removeOnSourceDeath = true;
    line.metadata.endsWithCasterStatusId = 'kimimaro_prison_defense';
    const found = S.readEffect(line);
    assert.equal(found.sentence, 'weaken');
    S.writeLine(line, { ...found.values, amount: 15 }, found.values, ctx);
    assert.equal(line.metadata.nonAfflictionDamageDebuffFlat, 15);
    assert.equal(line.metadata.removeOnSourceDeath, true);
    assert.equal(line.metadata.endsWithCasterStatusId, 'kimimaro_prison_defense');
});

test('the new lines save the settings the engine reads', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, character.skills[0]);
    const self = S.BY_ID.selfDamage.create({ amount: 5, kind: 'affliction', exact: 'exact', lethal: 'can' }, ctx);
    assert.deepEqual(self, { type: 'damage', amount: 5, scope: 'self', metadata: { afflictionDamage: true, exactSelfDamage: true } });
    const boost = S.BY_ID.skillBoost.create({ skills: ['kimimaro-camellia', 'kimimaro-harden'], amount: 10, direction: 'more', turns: 99, until: '' }, ctx);
    assert.deepEqual(boost.metadata.skillDamageBonuses, { 'kimimaro-camellia': 10, 'kimimaro-harden': 10 });
    const gain = S.BY_ID.gainChakraEachTurn.create({ amount: 1, chakra: 'random', turns: 99, starts: 'now' }, ctx);
    assert.deepEqual(gain.metadata.turnEndGainChakra, { chakraType: 'random', amount: 1 });
    const lock = S.BY_ID.lockSkills.create({ slots: [0, 1, 3], turns: 2 }, ctx);
    assert.deepEqual(lock.metadata.cannotUseSkillIndices, [0, 1, 3]);
    assert.equal(S.BY_ID.lockSkills.describe(S.readEffect(lock).values, ctx), 'Kimimaro cannot use bone-sword, camellia and ribcage for 2 turns.');
    const counter = S.BY_ID.counter.create({ ...S.defaults('counter'), setOff: 'Physical', damage: 10, hit: 'physical', repeat: 'keep', stun: 1, stunWhat: 'physical,strategic' }, ctx);
    assert.deepEqual(counter.metadata.triggerOnEnemyHarmfulSkillClassesAny, ['Physical']);
    assert.equal(counter.metadata.trapReappliesSelf, true);
    assert.deepEqual(counter.metadata.counterDamageSkillClasses, ['Physical']);
    assert.deepEqual(counter.metadata.counterStatusMetadata.cannotUseSkillClasses, ['physical', 'strategic']);
    assert.equal(S.readEffect(counter).values.setOff, 'Physical');
    const dot = S.BY_ID.damageOverTime.create({ ...S.defaults('damageOverTime'), who: 'self', amount: 20 }, ctx);
    assert.equal(dot.metadata.exactSelfDamage, true, 'damage put on yourself each turn is exact');
    // Live self-damage (Gai's Sixth Gate) opens as "Take damage yourself", raised by bonuses as before.
    const gai = live.find((entry) => entry.characterId === 'maito-gai');
    const gate = gai.skills.find((skill) => skill.id === 'maito-gai-sixth-gate-opening').effects.find((effect) => effect.type === 'damage');
    assert.deepEqual(S.readEffect(gate).values, { amount: 30, kind: 'affliction', exact: 'boosted', lethal: 'can' });
});

test('the new success events are trigger lines, and an aura on allies ends with its owner', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, { name: 'passive' });
    const rule = S.createTrigger('teamCounters', 'heal', { who: 'self', amount: 10 }, ctx);
    assert.deepEqual(rule.when, { event: 'counterSucceeds', whose: 'team' });
    assert.equal(S.readTrigger(rule).event, 'teamCounters');
    const aura = S.createTrigger('matchStart', 'classBoost', { ...S.defaults('classBoost'), who: 'all-other-allies' }, ctx);
    assert.equal(aura.do[0].on, 'otherAllies');
    assert.equal(aura.do[0].metadata.removeOnSourceDeath, true);
    assert.equal(S.readTrigger(aura).sentence, 'classBoost');
    const unlock = S.createTrigger('questCompleted', 'removeStatus', { status: 'kimimaro_lock', who: 'self' }, ctx);
    assert.deepEqual(unlock.do[0], { type: 'remove_status', statusId: 'kimimaro_lock', on: 'owner' });
    assert.equal(S.readTrigger(unlock).sentence, 'removeStatus');
});

test('saving fills in the ongoing class of Action and Control skills and fixes stale live-number tooltips', () => {
    // Kid Gaara as he was on live before the Nov 29 data fix: no ongoing class, a stale tooltip.
    const gaara = clone(live.find((entry) => entry.characterId === 'kid-gaara'));
    const binding = gaara.skills.find((skill) => skill.id === 'kid-gaara-controlled-sand-binding');
    binding.effects.forEach((effect) => { if (effect.metadata) delete effect.metadata.ongoingClass; });
    gaara.skills.find((skill) => skill.id === 'kid-gaara-sand-dome').effects[1].metadata.tooltipText =
        'This character has 20 affliction defense: it absorbs affliction damage.';
    assert.ok(S.ongoingClassProblems(binding).length > 0);
    assert.ok(messages(gaara).some((text) => /isn't marked as control/.test(text)), 'the checks explain it');
    assert.equal(S.syncOngoingClass(binding) > 0, true);
    assert.deepEqual(S.ongoingClassProblems(binding), []);
    assert.equal(S.refreshTemplatedTooltips(gaara), 1);
    const dome = gaara.skills.find((skill) => skill.id === 'kid-gaara-sand-dome').effects[1];
    assert.equal(dome.metadata.tooltipText, 'This character has 10 affliction defense: it absorbs affliction damage.');
});

test('the checks explain quests, swaps and dependencies that cannot work', () => {
    const noProgress = kimimaro();
    noProgress.passive.awakening = { statusId: 'k_awakened', progressGoal: 3, metadata: { helpful: true, tooltipText: 'Done.' } };
    assert.ok(messages(noProgress).some((text) => /^error: Nothing adds progress/.test(text)));
    const noGoal = kimimaro();
    noGoal.passive.awakening = { statusId: 'k_awakened', progressEvents: [{ when: { event: 'counterSucceeds' }, amount: 1 }], metadata: { helpful: true, tooltipText: 'Done.' } };
    assert.ok(messages(noGoal).some((text) => /^error: The quest has no goal/.test(text)));
    assert.ok(messages(noGoal).some((text) => /^error: The quest lists what adds progress, but has no progress goal/.test(text)));

    const loop = kimimaro();
    loop.skills[0].effects.push({ type: 'apply_status', statusId: 'a_to_b', duration: 1, scope: 'self', metadata: { helpful: true, tooltipText: 'x', skillReplacements: { 'kimimaro-spine': 'kimimaro-fern' } } });
    loop.skills[1].effects.push({ type: 'apply_status', statusId: 'b_to_a', duration: 1, scope: 'self', metadata: { helpful: true, tooltipText: 'x', skillReplacements: { 'kimimaro-fern': 'kimimaro-spine' } } });
    assert.ok(messages(loop).some((text) => /swap into each other/.test(text)));

    const self = kimimaro();
    self.skills[0].effects.push({ type: 'apply_status', statusId: 'odd', duration: 2, scope: 'self', metadata: { helpful: true, tooltipText: 'x', endsWithCasterStatusId: 'odd' } });
    assert.ok(messages(self).some((text) => /^error: This status is set to end when it itself ends/.test(text)));

    const rules = kimimaro();
    rules.passive.rules = [{ when: { event: 'counterSucceeds' }, limit: { perTurn: 0 }, do: [{ type: 'quest_progress', amount: 1 }] }];
    const text = messages(rules);
    assert.ok(text.some((entry) => /limit that isn't a whole number/.test(entry)));
    assert.ok(text.some((entry) => /adds quest progress, but this character's passive has no quest/.test(entry)));
});

test('the checks accept every new setting and line without calling it unknown', () => {
    const character = kimimaro();
    const ctx = S.contextFor(character, character.skills[0]);
    ['selfDamage', 'skillBoost', 'classBoost', 'takeMore', 'cantProtect', 'skillsPierce', 'skillCost', 'lockSkills', 'cooldownPenalty',
        'freezeCooldowns', 'gainChakraEachTurn', 'removeChakraEachTurn', 'stealChakraEachTurn'].forEach((id) => {
        const values = { ...S.defaults(id) };
        if (S.BY_ID[id].fields.some((field) => field.kind === 'skills')) values.skills = ['kimimaro-camellia'];
        if (id === 'lockSkills') values.slots = [1];
        character.skills[0].effects.push(S.BY_ID[id].create(values, ctx));
    });
    const counter = S.BY_ID.counter.create({ ...S.defaults('counter'), setOff: 'nonStrategic', repeat: 'keep', hit: 'piercing-physical', damage: 5 }, ctx);
    counter.metadata.endsWithCasterStatusId = 'kimimaro_bone_sword_skillboost';
    character.skills[0].effects.push(counter);
    character.skills[0].skilldescription = 'Kimimaro takes 10 damage.';
    const unknown = issuesFor(character).filter((issue) => /isn't a status setting the builder knows|does nothing on|isn't read on/.test(issue.message));
    assert.deepEqual(unknown, []);
});
