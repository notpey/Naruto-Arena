// Character Editor lines for mechanics the engine already had but the editor could not build:
// counter follow-ups, a status's own "when" lines, status options, class-only invulnerability and
// cost increases, retaliation, delay with a check, and resetting a cooldown. Each one is built the
// way the editor builds it, then played on the test bench.
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const S = require('../character-sentences');
const { runTestBench } = require('../services/testBench');
const { checkCharacter } = require('../character-builder-checks');
const { getBuilderCatalog } = require('../data/builder');

const catalog = getBuilderCatalog(live);
const clone = (value) => structuredClone(value);
const byId = (id) => clone(live.find((character) => character.characterId === id));
let fresh = 0;
const contextOf = (character, skill) => ({ ...S.contextFor(character, skill), newStatusId: (kind) => `${character.characterId.replace(/-/g, '_')}_${kind}_t${fresh += 1}` });
const problems = (character) => checkCharacter(character, { catalog, roster: live }).filter((issue) => issue.level === 'error');
const play = (character, steps, allies = [character.characterId, 'haruno-sakura', 'uchiha-sasuke']) => {
    const result = runTestBench({ roster: live.map((entry) => (entry.characterId === character.characterId ? character : entry)),
        character, allies, enemies: ['inuzuka-kiba', 'rock-lee', 'aburame-shino'], steps });
    assert.ok(result.ok, result.error);
    return result.frames;
};
const unit = (frame, side, slot) => frame.units.find((entry) => entry.side === side && entry.slot === slot);
const skillOf = (id, name) => live.find((character) => character.characterId === id).skills.find((skill) => skill.name === name);
const garouga = skillOf('inuzuka-kiba', 'Garouga');
const leeHit = skillOf('rock-lee', 'High Speed Taijutsu');

test('new lines: a counter or trap can do more to whoever sets it off', () => {
    const character = byId('kidomaru');
    const skill = character.skills.find((entry) => entry.name === 'Golden Kunai Trap');
    const trap = skill.effects[0];
    skill.effects = [trap];
    delete trap.metadata.counterEffectsToAttacker; // start from a trap with no follow-ups
    assert.ok(S.canFollowUp('freezeCooldowns'));
    assert.ok(!S.canFollowUp('heal'), 'only harm lands on whoever sets it off');
    assert.ok(S.addFollowUp(trap, 'freezeCooldowns', contextOf(character, skill)));
    assert.ok(S.readEffect(trap), 'still reads as a trap line');
    assert.deepEqual(S.readFollowUps(trap).map((entry) => entry.sentence), ['freezeCooldowns']);
    assert.match(S.describeSkill(skill, character), /Whoever sets it off also: their cooldowns are frozen for 1 turn\./);
    // Editing the trap keeps its follow-ups.
    const found = S.readEffect(trap);
    S.writeLine(trap, { ...found.values, damage: 25 }, found.values, contextOf(character, skill));
    assert.equal(trap.metadata.counterEffectsToAttacker.length, 1);
    assert.deepEqual(problems(character), []);

    // Played: only the enemy who sets it off gets frozen cooldowns.
    skill.hiddenFromSelectionViewer = false;
    const index = character.skills.findIndex((entry) => entry.name === 'Golden Boomerangs');
    character.skills[index] = { ...skill, id: character.skills[index].id };
    const frames = play(character, [{ do: 'cast', side: 'p1', slot: 0, skillId: character.skills[index].id, target: { side: 'p2', slot: 0 } },
        { do: 'endTurn' }, { do: 'cast', side: 'p2', slot: 0, skillId: garouga.id, target: { side: 'p1', slot: 1 } }]);
    const last = frames[frames.length - 1];
    assert.ok(unit(last, 'p2', 0).statuses.some((status) => /frozen/.test(status.text)), 'Kiba set it off');
    assert.ok(!unit(last, 'p2', 1).statuses.some((status) => /frozen/.test(status.text)), 'Lee did not');
});

test('new lines: a status can carry its own "when" lines', () => {
    const character = byId('jiraiya-2');
    const skill = character.skills.find((entry) => entry.name === 'Summoning: Toad Mouth Bind');
    const ctx = contextOf(character, skill);
    const status = S.BY_ID.marker.create({ who: 'all-allies', kind: 'helpful', turns: 2 }, ctx);
    status.metadata.rules = [S.createTrigger('hitByPhysical', 'invulnerable', { ...S.defaults('invulnerable'), who: 'self', turns: 1 }, { ...ctx, name: 'the holder' })];
    skill.effects.push(status);
    assert.equal(S.readEffect(status).sentence, 'marker', 'a status with "when" lines still reads as its line');
    assert.equal(S.readTrigger(status.metadata.rules[0]).event, 'hitByPhysical');
    assert.deepEqual(problems(character), []);
    const frames = play(character, [{ do: 'cast', side: 'p1', slot: 0, skillId: skill.id, target: { side: 'p1', slot: 0 } }, { do: 'endTurn' },
        { do: 'cast', side: 'p2', slot: 1, skillId: leeHit.id, target: { side: 'p1', slot: 1 } }],
    ['jiraiya-2', 'haruno-sakura', 'uchiha-sasuke']);
    assert.ok(unit(frames[frames.length - 1], 'p1', 1).statuses.some((entry) => entry.text === 'This character is invulnerable.'),
        'Sakura turns invulnerable after a Physical hit');
});

test('new lines: "adds up when used again" stacks a status, with a live-number tooltip', () => {
    const character = byId('kimimaro');
    const skill = character.skills.find((entry) => entry.name === 'Harden Bones');
    skill.cooldown = 0;
    skill.effects.forEach((effect) => assert.ok(S.setStatusOption(effect, 'stack', true)));
    assert.deepEqual(skill.effects[0].metadata.mergeNumericAddKeys, ['damageBonusFlat']);
    assert.equal(skill.effects[0].metadata.tooltipTextTemplate, 'This character deals {damageBonusFlat} additional damage.');
    assert.ok(S.readEffect(skill.effects[0]), 'still a plain line');
    const frames = play(character, [{ do: 'cast', side: 'p1', slot: 0, skillId: skill.id }, { do: 'endTurn' }, { do: 'endTurn' },
        { do: 'cast', side: 'p1', slot: 0, skillId: skill.id }]);
    const texts = unit(frames[frames.length - 1], 'p1', 0).statuses.map((entry) => entry.text);
    assert.ok(texts.includes('This character deals 10 additional damage.'));
    assert.ok(texts.includes('This character has 10 destructible defense.'));
    // Options that don't fit a status aren't offered.
    const ids = S.statusOptions(skill.effects[0], false).map((option) => option.id);
    assert.ok(!ids.includes('single') && !ids.includes('ignore'), 'a helpful status on the user is never "one enemy at a time"');
});

test('new lines: retaliation, class-only invulnerability and class-only cost increases', () => {
    const character = byId('sandaime-hokage');
    const skill = character.skills.find((entry) => entry.name === 'Summoning: Enma');
    skill.effects = skill.effects.filter((effect) => !effect.metadata?.onEnemySkillTargetedDamageToSourceAmount); // start without Enma's own
    const ctx = contextOf(character, skill);
    skill.effects.push(S.BY_ID.retaliate.create({ who: 'all-allies', by: '', amount: 5, hit: 'piercing-physical', turns: 99 }, ctx));
    assert.match(S.describeSkill(skill, character), /enemies who use a skill on Sandaime and allies take 5 piercing physical damage/);
    assert.deepEqual(checkCharacter(character, { catalog, roster: live }).filter((issue) => /isn't a status setting/.test(issue.message)), []);
    const frames = play(character, [{ do: 'cast', side: 'p1', slot: 0, skillId: skill.id }, { do: 'endTurn' },
        { do: 'cast', side: 'p2', slot: 0, skillId: garouga.id, target: { side: 'p1', slot: 1 } }]);
    assert.equal(unit(frames[frames.length - 1], 'p2', 0).hp, 95, 'Kiba takes 5 for using a skill on Sakura');

    const invulnerable = S.BY_ID.invulnerable.create({ who: 'self', against: 'Physical', turns: 1 }, ctx);
    assert.deepEqual(invulnerable.metadata.invulnerableToSkillClasses, ['Physical']);
    assert.equal(invulnerable.metadata.invulnerable, undefined);
    assert.equal(S.readEffect(invulnerable).values.against, 'Physical');
    const cost = S.BY_ID.costMore.create({ who: 'all-enemy', which: 'Physical', amount: 1, turns: 3 }, ctx);
    assert.deepEqual(cost.metadata.randomCostIncreaseForSkillClasses, { Physical: 1 });
    assert.match(S.BY_ID.costMore.describe(S.readEffect(cost).values, ctx), /All enemies' Physical skills cost 1 more random chakra for 3 turns\./);
    // A stun on Physical and Chakra skills reads in either order (Shodai's Tree Strangulation).
    assert.equal(S.readEffect({ type: 'apply_status', statusId: 'x', duration: 1, scope: 'target',
        metadata: { harmful: true, cannotUseSkillClasses: ['physical', 'chakra'] } }).values.skills, 'physical,chakra');
});

test('new lines: a line can wait and have a check, and a kill can reset a cooldown', () => {
    const character = byId('kid-gaara');
    const skill = character.skills.find((entry) => entry.name === 'Dune Funeral');
    const ctx = contextOf(character, skill);
    // Start from the bonus happening now, with its check.
    if (S.readEffect(skill.effects[1]).delayed) assert.ok(S.setDelay(skill.effects, 1, 0, ctx));
    const saved = structuredClone(skill.effects[1]);
    const checkedStatus = skill.effects[1].condition.statusId;
    assert.ok(S.readEffect(skill.effects[1]).condition, 'the bonus has a check');
    assert.ok(S.setDelay(skill.effects, 1, 1, ctx));
    const found = S.readEffect(skill.effects[1]);
    assert.ok(found.delayed && found.condition, 'it waits and keeps its check');
    assert.equal(skill.effects[1].condition.statusId, checkedStatus);
    assert.match(S.describeSkill(skill, character), /If the target has .*, the following turn, Gaara deals 10 affliction damage/);
    assert.ok(S.setDelay(skill.effects, 1, 0, ctx));
    assert.deepEqual(skill.effects[1], saved, 'back to the line it was');

    const shodai = byId('shodai-hokage');
    const wave = shodai.skills.find((entry) => entry.name === 'Tree Wave Destruction');
    const rule = S.createTrigger('ownerKills', 'resetCooldown', { skills: [wave.id] }, contextOf(shodai, wave));
    S.writeTrigger(rule, { skill: wave.id }, contextOf(shodai, wave));
    assert.deepEqual(rule, { when: { event: 'ownerKills', relation: 'enemy', skillIds: [wave.id] }, do: [{ type: 'clear_cooldown', skillIds: [wave.id], on: 'owner' }] });
    shodai.passive = { ...(shodai.passive || {}), rules: [rule] };
    const cast = { do: 'cast', side: 'p1', slot: 0, skillId: wave.id, target: { side: 'p2', slot: 0 } };
    const kept = play(shodai, [cast]);
    assert.ok(unit(kept[kept.length - 1], 'p1', 0).cooldowns.length, 'no kill: the cooldown stays');
    const reset = play(shodai, [{ do: 'setHealth', side: 'p2', slot: 0, hp: 5 }, cast]);
    assert.deepEqual(unit(reset[reset.length - 1], 'p1', 0).cooldowns, [], 'a kill resets it');
    assert.ok(!S.SENTENCES.find((entry) => entry.id === 'resetCooldown').status, 'only "when" lines can reset a cooldown');
});
