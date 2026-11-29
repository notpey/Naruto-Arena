// Engine and editor support finished for Rehabilitated Gaara, Tayuya, Tsunade and Shizune, usable
// by any character:
//   - status setting stunsBecomeRandomCost (Gaara's Sand Cleanse): stuns land but don't stop the
//     owner; the skills they lock cost more random chakra instead
//   - quest goal afterTeamStuns (Tayuya's Cursed Seal): each enemy the team stuns counts once
//   - rule event teamUsesSkill with a skill-name filter (Tsunade's Legendary Sannin)
//   - rule chance, the "random enemy" target and turnEnds on the enemy's turn (Shizune's Tonton)
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const V = require('../character-rules-vocab');
const S = require('../character-sentences');
const { RULE_EVENTS, createRuleRunner } = require('../characterRules');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');
const { runTestBench } = require('../services/testBench');
const { FINISHED_CHARACTERS_1128_CHARACTER_IDS, applyFinishedCharacters1128 } = require('../services/finishedCharacters1128');

const byId = (id) => live.find((character) => character.characterId === id);
const skillOf = (characterId, skillId) => byId(characterId).skills.find((skill) => skill.id === skillId);
const end = { do: 'endTurn' };
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId, ...(target ? { target } : {}) });
const unitAt = (frame, side, slot) => frame.units.find((unit) => unit.side === side && unit.slot === slot);
const hasStatus = (frame, side, slot, id) => unitAt(frame, side, slot).statuses.some((status) => status.id === id);
const bench = (character, allies, enemies, steps) => {
    const result = runTestBench({ roster: live, character: byId(character), allies, enemies, steps });
    assert.equal(result.ok, true, result.error);
    return result;
};
const randomCost = (state, skill) => battle.computeEffectiveEnergyCost({ skill, actorState: state }).requiredRandom;
const gaaraState = () => {
    const state = { statuses: [], cooldowns: {} };
    battle.applyStatus({ targetState: state, statusId: 'test_sand_cleanse', duration: 99, sourceSkillId: null,
        metadata: { helpful: true, permanent: true, stunsBecomeRandomCost: 1 } });
    return state;
};
const stun = (state, statusId, metadata) => battle.applyStatus({ targetState: state, statusId, duration: 1,
    sourceSkillId: null, sourceUsername: 'p2', sourceSlot: 0, metadata: { harmful: true, ...metadata } });

// ------------------------------------------------------------------ Gaara: stuns become cost
test('stunsBecomeRandomCost: a full stun lands but leaves the owner able to act, for 1 more random chakra', () => {
    const state = gaaraState();
    const quicksand = skillOf('rehabilitated-gaara', 'rehabilitated-gaara-quicksand-waterfall');
    const before = randomCost(state, quicksand);
    stun(state, 'test_stun', { cannotUseSkills: true, tooltipText: 'This character is stunned.' });
    const placed = state.statuses.find((status) => status.id === 'test_stun');
    assert.ok(placed, 'the stun is still on the owner');
    assert.equal(placed.metadata.cannotUseSkills, undefined);
    assert.deepEqual(placed.metadata.stunLocksAsCost, { cannotUseSkills: true });
    assert.match(placed.metadata.tooltipText, /^This character is stunned\. This stun doesn't stop this character: all skills cost 1 more random chakra instead\.$/);
    assert.equal(battle.isActorUnableToUseSkills(state), false);
    assert.equal(battle.isUnitStunnedForSkill(state, { classes: quicksand.classes }), false);
    assert.equal(randomCost(state, quicksand), before + 1);
});

test('stunsBecomeRandomCost: a partial stun only raises the skills it locks, and stuns never add up', () => {
    const state = gaaraState();
    const funeral = skillOf('rehabilitated-gaara', 'rehabilitated-gaara-desert-imperial-funeral'); // Physical
    const quicksand = skillOf('rehabilitated-gaara', 'rehabilitated-gaara-quicksand-waterfall'); // Strategic
    const physical = randomCost(state, funeral);
    const strategic = randomCost(state, quicksand);
    stun(state, 'test_physical_stun', { cannotUseSkillClasses: ['physical'] });
    assert.equal(randomCost(state, funeral), physical + 1);
    assert.equal(randomCost(state, quicksand), strategic);
    stun(state, 'test_full_stun', { cannotUseSkills: true });
    assert.equal(randomCost(state, funeral), physical + 1, 'two stuns at once still cost 1 more, not 2');
    assert.equal(randomCost(state, quicksand), strategic + 1);
});

test('stunsBecomeRandomCost: helpful statuses, unmarked units and stuns that cannot be ignored are left alone', () => {
    const plain = { statuses: [], cooldowns: {} };
    stun(plain, 'test_stun', { cannotUseSkills: true });
    assert.equal(plain.statuses[0].metadata.cannotUseSkills, true);

    const state = gaaraState();
    stun(state, 'test_unignorable', { cannotUseSkills: true, cannotIgnoreStuns: true });
    assert.equal(state.statuses.find((status) => status.id === 'test_unignorable').metadata.cannotUseSkills, true);
    battle.applyStatus({ targetState: state, statusId: 'test_helpful_lock', duration: 1, sourceSkillId: null,
        metadata: { helpful: true, cannotUseSkillClasses: ['physical'] } });
    assert.deepEqual(state.statuses.find((status) => status.id === 'test_helpful_lock').metadata.cannotUseSkillClasses, ['physical']);
});

test('Rehabilitated Gaara: stunned, he still uses Desert Imperial Funeral, and Quicksand adds 10 damage', () => {
    const result = bench('rehabilitated-gaara', ['rehabilitated-gaara', 'tsunade', 'shizune'], ['tayuya', 'haku', 'ebisu'], [
        cast('p1', 0, 'rehabilitated-gaara-quicksand-waterfall'), end,
        cast('p2', 0, 'tayuya-demonic-flute-genjutsu'), end,
        cast('p1', 0, 'rehabilitated-gaara-desert-imperial-funeral', { side: 'p2', slot: 1 }),
    ]);
    const last = result.frames.at(-1);
    assert.equal(last.note, '');
    assert.ok(hasStatus(last, 'p1', 0, 'tayuya_demonic_flute_genjutsu_stun'), 'the stun is still on Gaara');
    // 35 piercing damage plus 10 from Quicksand's mark, on every enemy it marked.
    [0, 1, 2].forEach((slot) => assert.equal(unitAt(last, 'p2', slot).hp, 55));
});

test('Rehabilitated Gaara: Sand Mastery deals physical damage and ends if Gaara dies', () => {
    const mastery = skillOf('rehabilitated-gaara', 'rehabilitated-gaara-sand-mastery');
    const damage = mastery.effects.find((effect) => effect.statusId === 'rehabilitated_gaara_sand_mastery_damageovertime');
    assert.deepEqual(damage.metadata.turnEndSkillClasses, ['Physical']);
    assert.equal(damage.metadata.removeOnSourceDeath, true);
    assert.equal(byId('rehabilitated-gaara').passive.awakening, undefined, 'Sand Cleanse is no longer a quest');
});

// ------------------------------------------------------------------ Tayuya: team stun quest
test('Tayuya: her team stunning 5 enemies completes Cursed Seal; one skill counts once per enemy', () => {
    const result = bench('tayuya', ['tayuya', 'tsunade', 'shizune'], ['haku', 'ebisu', 'pakkun'], [
        cast('p1', 0, 'tayuya-demonic-flute-genjutsu'), end, end, // 3 enemies
        cast('p1', 1, 'tsunade-heavenly-foot-of-pain', { side: 'p2', slot: 0 }), end, end, // 1 enemy, 2 stun statuses
        cast('p1', 1, 'tsunade-heavenly-foot-of-pain', { side: 'p2', slot: 1 }), // the 5th
    ]);
    const passiveText = (frame) => unitAt(frame, 'p1', 0).statuses.find((status) => status.id === 'tayuya_cursed_seal_tayuya').text;
    assert.match(passiveText(result.frames[0]), /Progress: 0\/5/);
    assert.match(passiveText(result.frames[1]), /Progress: 3\/5/);
    const afterFoot = result.frames[4];
    assert.match(passiveText(afterFoot), /Progress: 4\/5/, "Heavenly Foot of Pain's two stuns on one enemy count once");
    assert.equal(hasStatus(afterFoot, 'p1', 0, 'tayuya_cursed_seal_tayuya_awakened'), false);
    const done = result.frames.at(-1);
    assert.ok(hasStatus(done, 'p1', 0, 'tayuya_cursed_seal_tayuya_awakened'));
    assert.match(passiveText(done), /is complete/);
});

test('Tayuya: statuses that are not stuns never count toward the quest', () => {
    // Shizune's Tonton mark lands on an enemy every turn; it is not a stun.
    const result = bench('tayuya', ['tayuya', 'shizune', 'tsunade'], ['haku', 'ebisu', 'pakkun'], [end, end, end, end]);
    result.frames.forEach((frame) => {
        const passive = unitAt(frame, 'p1', 0).statuses.find((status) => status.id === 'tayuya_cursed_seal_tayuya');
        assert.match(passive.text, /Progress: 0\/5/, frame.step);
    });
});

test('Tayuya: Summoning Doki is an Action skill, and Phantom Sound Chains keeps its cooldown', () => {
    skillOf('tayuya', 'tayuya-summoning-doki').effects.forEach((effect) => assert.equal(effect.metadata.ongoingClass, 'action'));
    assert.equal(skillOf('tayuya', 'tayuya-demonic-flute-phantom-sound-chains').useBaseSkillCooldown, true);
});

// ------------------------------------------------------------------ Tsunade: Legendary Sannin
test('Tsunade: a Major Summoning by her or an ally makes her invulnerable through the enemy turn', () => {
    const result = bench('tsunade', ['tsunade', 'jiraiya', 'shizune'], ['haku', 'ebisu', 'pakkun'], [
        cast('p1', 0, 'tsunade-major-summoning-katsuyu'), end, end, end, end,
        cast('p1', 1, 'jiraiya-major-summoning-gamabunta', { side: 'p2', slot: 0 }), end,
    ]);
    const invulnerable = (index) => hasStatus(result.frames[index], 'p1', 0, 'tsunade_legendary_sannin_invulnerable');
    assert.equal(invulnerable(1), true, 'after Katsuyu');
    assert.equal(invulnerable(2), true, 'through the end of her own turn');
    assert.equal(invulnerable(3), true, "through the enemy's turn");
    assert.equal(invulnerable(4), false, 'gone after her next turn');
    assert.equal(invulnerable(6), true, "after Jiraiya's Major Summoning: Gamabunta");
    assert.equal(invulnerable(7), true);
});

test('Tsunade: other skills do not trigger Legendary Sannin', () => {
    const result = bench('tsunade', ['tsunade', 'jiraiya', 'shizune'], ['haku', 'ebisu', 'pakkun'], [
        cast('p1', 0, 'tsunade-heavenly-foot-of-pain', { side: 'p2', slot: 0 }),
        cast('p1', 1, 'jiraiya-summoning-toad-mouth-bind', { side: 'p2', slot: 1 }),
    ]);
    result.frames.forEach((frame) => assert.equal(hasStatus(frame, 'p1', 0, 'tsunade_legendary_sannin_invulnerable'), false, frame.step));
});

test("Tsunade: Katsuyu's healing ends if she dies", () => {
    skillOf('tsunade', 'tsunade-major-summoning-katsuyu').effects.filter((effect) => effect.type === 'apply_status')
        .forEach((effect) => assert.equal(effect.metadata.removeOnSourceDeath, true));
});

// ------------------------------------------------------------------ Shizune: Tonton Assist!
const TONTON = 'shizune_tonton_assist_target';
const marked = (frame) => [0, 1, 2].filter((slot) => hasStatus(frame, 'p2', slot, TONTON));

test('Shizune: Tonton targets one enemy for her team\'s turn; allies who use a skill on it heal 5', () => {
    const result = bench('shizune', ['shizune', 'tsunade', 'tayuya'], ['haku', 'ebisu', 'pakkun'], [
        { do: 'setHealth', side: 'p1', slot: 0, hp: 50 }, { do: 'setHealth', side: 'p1', slot: 1, hp: 50 },
        cast('p1', 0, 'shizune-prepared-needle-shot', { side: 'p2', slot: 2 }),
        cast('p1', 1, 'tsunade-heavenly-foot-of-pain', { side: 'p2', slot: 0 }), end, end,
    ]);
    assert.deepEqual(marked(result.frames[0]), [2], 'one enemy is targeted from the start');
    assert.equal(unitAt(result.frames[3], 'p1', 0).hp, 55, 'Shizune used a skill on the target: healed 5');
    assert.equal(unitAt(result.frames[4], 'p1', 1).hp, 50, 'Tsunade hit another enemy: no heal');
    assert.deepEqual(marked(result.frames[5]), [], "Tonton leaves when Shizune's team ends its turn");
    assert.equal(marked(result.frames[6]).length, 1, "and picks again when Shizune's turn comes");
});

test('Shizune: Tonton picks no enemy about 10% of the time', () => {
    const rules = byId('shizune').passive.rules;
    assert.deepEqual(rules.filter((rule) => rule.do.some((action) => action.type === 'apply_status')).map((rule) => rule.chance), [90, 90]);
    const result = bench('shizune', ['shizune', 'tsunade', 'tayuya'], ['haku', 'ebisu', 'pakkun'], Array.from({ length: 100 }, () => end));
    const ours = result.frames.filter((frame) => frame.turn === 'p1');
    const none = ours.filter((frame) => marked(frame).length === 0).length;
    assert.ok(none > 0 && none < ours.length / 4, `${none} of ${ours.length} turns had no target`);
    assert.ok(ours.every((frame) => marked(frame).length <= 1), 'never more than one target');
});

test("Shizune: Tonton's target is cleared when Shizune dies", () => {
    const result = bench('shizune', ['shizune', 'tsunade', 'tayuya'], ['haku', 'ebisu', 'pakkun'], [
        { do: 'setHealth', side: 'p1', slot: 0, hp: 1 }, end,
        cast('p2', 0, 'haku-flying-needles-of-death', { side: 'p1', slot: 0 }), end,
    ]);
    const last = result.frames.at(-1);
    assert.equal(unitAt(last, 'p1', 0).alive, false);
    assert.deepEqual(marked(last), []);
});

// ------------------------------------------------------------------ rule runner pieces
test('rules: chance, random enemy and the enemy turn end', () => {
    const board = {
        a: [{ alive: true, hp: 100, state: { statuses: [], cooldowns: {} } }],
        b: [{ alive: false, hp: 0, state: { statuses: [] } }, { alive: true, hp: 100, state: { statuses: [] } }],
    };
    const applied = [];
    const runner = createRuleRunner({
        applyStatus() {}, ensureUnitStateShape: (unit) => unit.state, refreshDerivedStatusTooltips() {},
        applyTriggeredEffectsFromStatus: ({ targetUsername, targetSlot }) => applied.push(`${targetUsername}:${targetSlot}`),
    });
    const status = { id: 'p', remainingTurns: 99, metadata: { rules: [
        { when: { event: 'turnEnds', whose: 'enemy' }, chance: 50, do: [{ type: 'heal', amount: 1, on: 'randomEnemy' }] },
    ] } };
    board.a[0].state.statuses.push(status);
    const realRandom = Math.random;
    try {
        Math.random = () => 0.2; // under 50%: fires
        runner.fireStatus({ match: { board }, event: 'turnEnds', username: 'a', slot: 0, status, info: { endingUsername: 'b' } });
        runner.fireStatus({ match: { board }, event: 'turnEnds', username: 'a', slot: 0, status, info: { endingUsername: 'a' } });
        Math.random = () => 0.7; // over 50%: does not
        runner.fireStatus({ match: { board }, event: 'turnEnds', username: 'a', slot: 0, status, info: { endingUsername: 'b' } });
    } finally {
        Math.random = realRandom;
    }
    assert.deepEqual(applied, ['b:1'], "only on the enemy's turn end, only when the chance hits, only on a living enemy");
    assert.ok(RULE_EVENTS.includes('teamUsesSkill'));
});

// ------------------------------------------------------------------ editor
test('editor: the new settings, goal, event and target are offered in plain words', () => {
    const catalog = getBuilderCatalog(live);
    assert.equal(catalog.statusSettings.stunsBecomeRandomCost.kind, 'int');
    assert.equal(catalog.questFields.afterTeamStuns.kind, 'int');
    assert.ok(V.EVENTS.some((event) => event.id === 'teamUsesSkill'));
    assert.ok(V.TARGETS.some((target) => target.id === 'randomEnemy'));
    assert.ok(V.EVENTS.find((event) => event.id === 'turnEnds').fields[0].options.some((option) => option.id === 'enemy'));
    const ctx = { statusName: (id) => id, skillName: (id) => id, isPassive: true };
    assert.equal(V.describeRule(byId('tsunade').passive.rules[0], ctx),
        'When the holder or an ally uses a skill whose name includes "Major Summoning": apply tsunade_legendary_sannin_invulnerable to the holder for 1 turn.');
    assert.equal(V.describeRule(byId('shizune').passive.rules[3], ctx),
        "When the holder's enemies end a turn (90% of the time): apply shizune_tonton_assist_target to a random enemy permanently.");
    assert.deepEqual(V.checkRules([{ when: { event: 'matchStart' }, chance: 0, do: [{ type: 'heal', amount: 5 }] }], ctx)
        .map((problem) => problem.level), ['error']);
});

test("editor: Tsunade's passive is a plain trigger line whose skill name can be changed", () => {
    const rule = structuredClone(byId('tsunade').passive.rules[0]);
    const found = S.readTrigger(rule);
    assert.deepEqual({ event: found.event, nameIncludes: found.nameIncludes, on: found.on, sentence: found.sentence },
        { event: 'teamUsesSkill', nameIncludes: 'Major Summoning', on: 'owner', sentence: 'invulnerable' });
    const ctx = S.contextFor(byId('tsunade'), { name: 'Legendary Sannin' });
    S.writeTrigger(rule, { nameIncludes: 'Summoning' }, ctx);
    assert.equal(rule.when.nameIncludes, 'Summoning');
    assert.equal(rule.do[0].statusId, 'tsunade_legendary_sannin_invulnerable');
    S.writeTrigger(rule, { nameIncludes: '' }, ctx);
    assert.deepEqual(rule.when, { event: 'teamUsesSkill' }, 'a blank name means any skill');
});

test("editor: Gaara's Sand Cleanse reads as an always-active line; the team-stun quest round-trips", () => {
    const start = byId('rehabilitated-gaara').startStatuses[0];
    const { permanent, cannotBeCleansed, ...metadata } = start.metadata;
    assert.deepEqual(S.readEffect({ type: 'apply_status', scope: 'self', ...start, metadata }),
        { sentence: 'stunsCostMore', values: { who: 'self', turns: 99, amount: 1 } });

    const character = { characterId: 'm', name: 'Hozuki Mangetsu', passive: { name: 'Hydrification' }, skills: [{ id: 'm-a', name: 'Water Fang' }] };
    const ctx = S.contextFor(character, { name: 'Hydrification' });
    const values = { goal: 'stuns', skills: 3, heal: 0, reduction: 0, boost: 5, partialStuns: false, swapFrom: '', swapTo: '', portrait: null };
    S.writeQuest(character.passive, values, null, ctx);
    const quest = character.passive.awakening;
    assert.equal(quest.afterTeamStuns, 3);
    assert.equal(quest.afterOwnerSkillUses, undefined);
    assert.match(quest.progressTooltipTextTemplate, /^Quest: Mangetsu's team stuns enemies 3 times\. Progress: \{awakeningTeamStuns\}\/3\./);
    assert.deepEqual(S.readQuest(quest), values);
    S.writeQuest(character.passive, { ...values, goal: 'skills' }, values, ctx);
    assert.equal(quest.afterOwnerSkillUses, 3);
    assert.equal(quest.afterTeamStuns, undefined);
    assert.match(quest.progressTooltipTextTemplate, /\{awakeningSkillUses\}\/3/);
});

test('editor: the four characters have no problems to fix', () => {
    const catalog = getBuilderCatalog(live);
    ['rehabilitated-gaara', 'tayuya', 'tsunade', 'shizune'].forEach((id) => {
        const errors = checkCharacter(byId(id), { catalog, roster: live }).filter((issue) => issue.level === 'error');
        assert.deepEqual(errors, [], id);
    });
});

// ------------------------------------------------------------------ deploy migration
test('migration: only the finished fields change; art and other admin edits are kept', () => {
    assert.deepEqual(FINISHED_CHARACTERS_1128_CHARACTER_IDS, ['rehabilitated-gaara', 'tayuya', 'tsunade', 'shizune']);
    FINISHED_CHARACTERS_1128_CHARACTER_IDS.forEach((id) => {
        const seed = byId(id);
        assert.deepEqual(applyFinishedCharacters1128(structuredClone(seed), seed), seed, `${id}: the files are already finished`);
    });

    // The live versions before this change (placeholders), with some admin art edits on top.
    const stored = (id, edit) => {
        const entry = structuredClone(byId(id));
        entry.facePicture = 'https://example.test/admin-face.png';
        entry.skills.forEach((skill) => { skill.skillimage = `https://example.test/${skill.id}.png`; });
        edit(entry);
        return entry;
    };
    const gaara = stored('rehabilitated-gaara', (entry) => {
        entry.passive.awakening = { statusId: 'old', afterOwnerSkillUses: 1, metadata: { ignoresPartialStuns: true } };
        delete entry.startStatuses;
        entry.skills[0].effects[0].metadata = { harmful: true, randomCostIncrease: 1 };
    });
    const tayuya = stored('tayuya', (entry) => { entry.passive.awakening.afterOwnerSkillUses = 5; delete entry.passive.awakening.afterTeamStuns; });
    const tsunade = stored('tsunade', (entry) => { delete entry.passive.rules; });
    const shizune = stored('shizune', (entry) => {
        delete entry.passive.rules;
        entry.startStatuses = [{ statusId: 'shizune_tonton_assist_healovertime', duration: 99, metadata: { turnEndHealFlat: 5 } }];
    });
    [gaara, tayuya, tsunade, shizune].forEach((entry) => {
        const seed = byId(entry.characterId);
        const migrated = applyFinishedCharacters1128(entry, seed);
        assert.equal(migrated.facePicture, 'https://example.test/admin-face.png', entry.characterId);
        migrated.skills.forEach((skill) => assert.equal(skill.skillimage, `https://example.test/${skill.id}.png`));
        assert.deepEqual(migrated.passive.awakening, seed.passive.awakening);
        assert.deepEqual(migrated.passive.rules, seed.passive.rules);
        assert.deepEqual(migrated.startStatuses, seed.startStatuses);
        assert.deepEqual(migrated.skills.map((skill) => skill.effects), seed.skills.map((skill) => skill.effects));
    });
});
