// Yashamaru: his kit built from Character Editor lines, on engine support any character can use:
//   - status setting targetableByAllyDamagingSkills (allies' damaging skills can target the holder)
//   - damage settings amountFromSourceMissingHp + maxAmount ("equal to missing health, at most 25")
//   - damage setting bonusIfTargetStatus in skills as well as rules ("10 more to anyone marked")
//   - rule filter damaged { fromAllyOnly } and the editor's new "when" events
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const SL = require('../character-sentences');
const { getBuilderCatalog } = require('../data/builder');
const { checkCharacter } = require('../character-builder-checks');
const { runTestBench } = require('../services/testBench');

const yashamaru = live.find((character) => character.characterId === 'yashamaru');
const ALLIES = ['yashamaru', 'uzumaki-naruto', 'haruno-sakura'];
const ENEMIES = ['uchiha-sasuke', 'aburame-shino', 'inuzuka-kiba'];
const end = { do: 'endTurn' };
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId,
    ...(target ? { target: { side: target[0], slot: target[1] } } : {}) });
const setHealth = (side, slot, hp) => ({ do: 'setHealth', side, slot, hp });
const run = (steps, character = yashamaru, allies = ALLIES) => {
    const result = runTestBench({ roster: live, character, allies, enemies: ENEMIES, steps });
    assert.equal(result.ok, true, result.error);
    return result.frames;
};
const unit = (frame, side, slot) => frame.units.find((entry) => entry.side === side && entry.slot === slot);
const hp = (frame, side, slot) => unit(frame, side, slot).hp;
const has = (frame, side, slot, statusId) => unit(frame, side, slot).statuses.some((status) => status.id === statusId);
const statusOf = (frame, side, slot, statusId) => unit(frame, side, slot).statuses.find((status) => status.id === statusId);

test('Explosive Purpose: allies can target Yashamaru with damaging skills only', () => {
    const frames = run([
        cast('p1', 2, 'inuzuka-kiba-dynamic-air-marking', ['p1', 0]),
        cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', ['p1', 0]),
    ], yashamaru, ['yashamaru', 'uzumaki-naruto', 'inuzuka-kiba']);
    // Dynamic Air Marking deals no damage, so Yashamaru is not a target for it.
    assert.match(frames[1].note, /can't target Yashamaru/);
    assert.equal(frames[2].note, '');
    assert.equal(hp(frames[2], 'p1', 0), 80);
    // Being hit by an ally unlocks Friendly Deception.
    assert.equal(has(frames[2], 'p1', 0, 'yashamaru_damaged_by_an_ally'), true);
});

test('Explosive Purpose: enemies, Yashamaru himself and an invulnerable Yashamaru are not ally targets', () => {
    const frames = run([
        cast('p1', 0, 'yashamaru-flying-kunais', ['p1', 0]),
        cast('p1', 0, 'yashamaru-play-along'),
        cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', ['p1', 0]),
        end,
        cast('p2', 0, 'uchiha-sasuke-dragon-flame-jutsu', ['p2', 1]),
    ]);
    assert.match(frames[1].note, /can't target Yashamaru/);
    assert.match(frames[3].note, /can't target Yashamaru/);
    assert.match(frames[5].note, /can't target Aburame Shino/);
});

test('Friendly Deception: locked until an ally damages Yashamaru; his own self-damage does not count', () => {
    const frames = run([
        cast('p1', 0, 'yashamaru-friendly-deception', ['p2', 0]),
        cast('p1', 0, 'yashamaru-flying-kunais', ['p2', 0]),
        cast('p1', 0, 'yashamaru-friendly-deception', ['p2', 0]),
    ]);
    assert.match(frames[1].note, /no one it can target/);
    assert.equal(hp(frames[2], 'p1', 0), 90);
    assert.equal(has(frames[2], 'p1', 0, 'yashamaru_damaged_by_an_ally'), false);
    assert.match(frames[3].note, /no one it can target/);
});

test('Friendly Deception: damage equal to missing health, never more than 25', () => {
    const frames = run([
        cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', ['p1', 0]),
        cast('p1', 0, 'yashamaru-friendly-deception', ['p2', 0]),
        // Cooldown 1: Yashamaru's next turn passes before he can use it again.
        end, end, end, end,
        setHealth('p1', 0, 30),
        cast('p1', 0, 'yashamaru-friendly-deception', ['p2', 1]),
    ]);
    assert.equal(hp(frames[2], 'p2', 0), 80, '20 missing health deals 20');
    assert.equal(hp(frames.at(-1), 'p2', 1), 75, '70 missing health is held to 25');
});

test('Flying Kunais: 10 affliction to Yashamaru, 15 to the target and 10 to the other enemies', () => {
    const frames = run([cast('p1', 0, 'yashamaru-flying-kunais', ['p2', 0])]);
    assert.equal(hp(frames[1], 'p1', 0), 90);
    assert.equal(hp(frames[1], 'p2', 0), 85);
    assert.equal(hp(frames[1], 'p2', 1), 90);
    assert.equal(hp(frames[1], 'p2', 2), 90);
});

test('Flying Kunais: the enemy hits are physical only, though the skill also has the Affliction class', () => {
    const flyingKunais = yashamaru.skills.find((skill) => skill.id === 'yashamaru-flying-kunais');
    flyingKunais.effects.filter((effect) => effect.scope !== 'self').forEach((effect) => {
        assert.deepEqual(effect.metadata.skillClasses, ['Physical']);
        assert.equal(effect.metadata.afflictionDamage, undefined);
    });
});

test('Manipulating Attack Blades: +5 each turn, ends on an enemy Physical skill, and marks that enemy', () => {
    const frames = run([
        cast('p1', 0, 'yashamaru-manipulating-attack-blades'),
        end, end,
        end, end,
        cast('p1', 0, 'yashamaru-flying-kunais', ['p2', 0]),
        end,
        cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', ['p1', 0]),
        end, end, end,
    ]);
    const afterTwoTurns = frames[5];
    assert.equal(statusOf(afterTwoTurns, 'p1', 0, 'yashamaru_attack_blades').counters['attack blades'], 2);
    // 15 + 2 x 5 to the target, 10 + 2 x 5 to the others.
    assert.equal(hp(frames[6], 'p2', 0), 75);
    assert.equal(hp(frames[6], 'p2', 1), 80);
    // Sasuke's Physical skill ends it and marks Sasuke; the stacks already gained stay.
    const afterHit = frames[8];
    assert.equal(has(afterHit, 'p1', 0, 'yashamaru_manipulating_attack_blades'), false);
    assert.equal(has(afterHit, 'p2', 0, 'yashamaru_explosive_finale_mark'), true);
    assert.equal(has(afterHit, 'p2', 1, 'yashamaru_explosive_finale_mark'), false);
    assert.equal(statusOf(frames.at(-1), 'p1', 0, 'yashamaru_attack_blades').counters['attack blades'], 2);
});

test('Manipulating Attack Blades: a non-Physical enemy skill does not end it', () => {
    const frames = run([
        cast('p1', 0, 'yashamaru-manipulating-attack-blades'),
        end,
        cast('p2', 0, 'uchiha-sasuke-dragon-flame-jutsu', ['p1', 0]),
    ]);
    assert.equal(has(frames.at(-1), 'p1', 0, 'yashamaru_manipulating_attack_blades'), true);
    assert.equal(has(frames.at(-1), 'p2', 0, 'yashamaru_explosive_finale_mark'), false);
});

test('Explosive Finale: when Yashamaru dies, all enemies take 25 affliction, the marked one 10 more', () => {
    const frames = run([
        cast('p1', 0, 'yashamaru-manipulating-attack-blades'),
        end,
        cast('p2', 0, 'uchiha-sasuke-shadow-shuriken-technique', ['p1', 0]),
        end,
        setHealth('p1', 0, 5),
        cast('p1', 1, 'uzumaki-naruto-uzumaki-naruto-combo', ['p1', 0]),
    ]);
    const last = frames.at(-1);
    assert.equal(unit(last, 'p1', 0).alive, false);
    assert.equal(hp(last, 'p2', 0), 100 - 35);
    assert.equal(hp(last, 'p2', 1), 100 - 25);
    assert.equal(hp(last, 'p2', 2), 100 - 25);
});

test('Play-Along: invulnerable for 1 turn', () => {
    const frames = run([cast('p1', 0, 'yashamaru-play-along'), end, cast('p2', 0, 'uchiha-sasuke-dragon-flame-jutsu', ['p1', 0])]);
    assert.match(frames.at(-1).note, /can't target Yashamaru/);
});

test('maxAmount and bonusIfTargetStatus work on any skill damage', () => {
    const naruto = structuredClone(live.find((character) => character.characterId === 'uzumaki-naruto'));
    const combo = naruto.skills.find((skill) => skill.id === 'uzumaki-naruto-uzumaki-naruto-combo');
    combo.effects = [{ type: 'damage', amount: 40, scope: 'target', metadata: { maxAmount: 25 } },
        { type: 'damage', amount: 5, scope: 'target', metadata: { bonusIfTargetStatus: { statusId: 'uchiha_sasuke_two_tomoe_sharingan', amount: 7 } } }];
    const result = runTestBench({ roster: live, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ENEMIES, steps: [cast('p1', 0, combo.id, ['p2', 0])] });
    assert.equal(result.ok, true, result.error);
    // Sasuke's passive is the status: 25 (capped from 40) + 5 + 7.
    assert.equal(hp(result.frames.at(-1), 'p2', 0), 100 - 37);
});

test('Character Editor: every Yashamaru effect, passive line and rule reads as a plain line', () => {
    yashamaru.skills.forEach((skill) => skill.effects.forEach((effect) => {
        assert.ok(SL.readEffect(effect), `${skill.name} has a line the editor can't read`);
        (effect.metadata?.rules || []).forEach((rule) => assert.ok(SL.readTrigger(rule), `${skill.name} has a "when" line the editor can't read`));
    }));
    yashamaru.passive.rules.forEach((rule) => assert.ok(SL.readTrigger(rule)));
    const [always] = yashamaru.startStatuses;
    const { permanent, cannotBeCleansed, ...metadata } = always.metadata;
    assert.equal(SL.readEffect({ type: 'apply_status', scope: 'self', statusId: always.statusId, duration: 99, metadata }).sentence, 'allyTargetable');
    assert.deepEqual(checkCharacter(yashamaru, { catalog: getBuilderCatalog(live), roster: live }), []);
});

test('Character Editor: the new lines build what they read back', () => {
    const ctx = SL.contextFor(yashamaru, yashamaru.skills[0]);
    [
        ['missingHealthDamage', { kind: 'normal', type: 'physical', most: 25, who: 'target' }],
        ['damageVsStatus', { amount: 25, kind: 'affliction', type: '', who: 'all-enemy', extra: 10, status: 'yashamaru_explosive_finale_mark' }],
        ['damagePerStack', { amount: 15, kind: 'normal', type: 'chakra', who: 'target', per: 5, stack: 'yashamaru_attack_blades|attackBlades' }],
    ].forEach(([id, values]) => {
        const effect = SL.BY_ID[id].create(values, ctx);
        assert.deepEqual(SL.readEffect(effect), { sentence: id, values });
    });
    // Missing-health damage is worked out when the skill is used, so it can't wait for a later turn.
    assert.equal(SL.canDelay('missingHealthDamage'), false);
    assert.equal(SL.canTrigger('gainStack'), true);
    assert.ok(SL.TRIGGER_EVENTS.find((event) => event.id === 'ownerDies'));
});

test('deploy migration: builds the live Yashamaru\'s kit and keeps his art and text', async () => {
    const server = require('../server.js');
    // Yashamaru as admins made him in the ACP: skills written out, no effects, art of their own.
    const asLive = structuredClone(yashamaru);
    asLive.facePicture = 'https://example.com/new-yashamaru.png';
    asLive.skills.forEach((skill) => { skill.effects = []; delete skill.actorCondition; skill.skillimage = `https://example.com/${skill.id}.png`; });
    asLive.skills[2].skilldescription = 'Edited in the ACP.';
    delete asLive.passive.rules;
    delete asLive.startStatuses;
    const store = new Map([
        ['characters', { key: 'characters', characters: [asLive] }],
        ['character_migrations', { key: 'character_migrations', completed: {} }],
    ]);
    server.__setTestAppStateCollection({
        findOne: async ({ key }) => store.get(key) || null,
        updateOne: async ({ key }, update) => { store.set(key, { ...(store.get(key) || {}), ...(update.$set || {}) }); },
    });
    try {
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'yashamaru');
        assert.equal(loaded.facePicture, 'https://example.com/new-yashamaru.png');
        assert.equal(loaded.skills[2].skilldescription, 'Edited in the ACP.');
        loaded.skills.forEach((skill, index) => {
            assert.equal(skill.skillimage, `https://example.com/${skill.id}.png`);
            assert.deepEqual(skill.effects, yashamaru.skills[index].effects);
        });
        assert.deepEqual(loaded.skills[0].actorCondition, yashamaru.skills[0].actorCondition);
        assert.deepEqual(loaded.passive.rules, yashamaru.passive.rules);
        assert.deepEqual(loaded.startStatuses, yashamaru.startStatuses);
        assert.ok(store.get('character_migrations')['completed.yashamaru-kit-2026-12-05']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});

test('battle bot: never aims its damage at its own Yashamaru when enemies are there', () => {
    const { scorePlay } = require('../services/battleBot');
    const players = [{ username: 'p1', team: ALLIES.map((id) => live.findIndex((c) => c.characterId === id)) },
        { username: 'p2', team: ENEMIES.map((id) => live.findIndex((c) => c.characterId === id)) }];
    const match = { players, board: battle.buildInitialBoard(players, live), chakraPools: {}, economy: { turnCounts: { p1: 0, p2: 0 } } };
    Object.entries(match.board).forEach(([username, units]) => units.forEach((entry) => { entry.username = username; }));
    const naruto = live.find((character) => character.characterId === 'uzumaki-naruto');
    const options = battle.computeTargetOptions({ match, actingUsername: 'p1', actorSlot: 1, skillIndex: 0, characters: live });
    assert.ok(options.targets.some((target) => target.username === 'p1' && target.slot === 0));
    const play = scorePlay({ match, username: 'p1', actorSlot: 1, skill: naruto.skills[0], options, random: () => 0 });
    assert.equal(play.selection[0].username, 'p2');
});

test('deploy migration: Yashamaru\'s tooltips are reworded and his passive statuses share its icon; gameplay untouched', async () => {
    const server = require('../server.js');
    // Yashamaru as live had him before the tooltip pass (only the wording and display settings differ).
    const before = structuredClone(yashamaru);
    const blades = before.skills.find((skill) => skill.id === 'yashamaru-manipulating-attack-blades');
    blades.skilldescription = blades.skilldescription.replace('Explosive Purpose.', 'Explosive Finale.');
    const bladesStatus = blades.effects[0].metadata;
    bladesStatus.tooltipText = "At the start of each of Yashamaru's turns, he gains 1 Attack Blades: Flying Kunais deals 5 more damage for each, permanently. This ends when an enemy uses a Physical skill on him.";
    bladesStatus.rules[0].do[0].metadata.tooltipTextTemplate = 'Attack Blades: {attackBlades}. Flying Kunais deals 5 more damage for each.';
    bladesStatus.rules[1].do[0].metadata.tooltipText = "This character takes 10 more damage from Yashamaru's Explosive Finale.";
    before.passive.description = "Yashamaru can be targetted by allies' damaging skills. \nWhen Yashamaru dies, all enemies take 25 affliction damage.";
    const damaged = before.passive.rules[1].do[0].metadata;
    delete damaged.sourceSkillName; delete damaged.passiveAwakening;
    damaged.tooltipText = 'Yashamaru has been damaged by an ally: Friendly Deception can be used.';
    const start = before.startStatuses[0].metadata;
    delete start.sourceSkillName; delete start.passiveAwakening;
    start.tooltipText = "This character's allies can target them with damaging skills.";
    const store = new Map([
        ['characters', { key: 'characters', characters: [before] }],
        ['character_migrations', { key: 'character_migrations', completed: { 'yashamaru-kit-2026-12-05': new Date() } }],
    ]);
    server.__setTestAppStateCollection({
        findOne: async ({ key }) => store.get(key) || null,
        updateOne: async ({ key }, update) => { store.set(key, { ...(store.get(key) || {}), ...(update.$set || {}) }); },
    });
    try {
        const loaded = (await server.getStoredCharacters()).find((entry) => entry.characterId === 'yashamaru');
        assert.deepEqual(loaded.skills, yashamaru.skills);
        assert.deepEqual(loaded.passive, yashamaru.passive);
        assert.deepEqual(loaded.startStatuses, yashamaru.startStatuses);
        assert.ok(store.get('character_migrations')['completed.yashamaru-tooltips-2026-12-05']);
    } finally {
        server.__setTestAppStateCollection(null);
    }
});
