// Nov 28 reports: passive marks end with their owner (Hayate), Haku's Sacrifice shows when it has
// fired, and stun chips reach the player's screen (non-Strategic stuns).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const characters = require('../data/characters');
const battle = require('../battleLogic');
const statusDisplay = require('../status-display');

const indexOf = (id) => characters.findIndex((character) => character.id === id);
const pool = () => ({ taijutsu: 10, ninjutsu: 10, bloodline: 10, genjutsu: 10 });
const active = (unit, id) => unit.state.statuses.find((entry) => entry.id === id && entry.remainingTurns > 0);
const matchFor = (allies, enemies) => {
    const players = [{ username: 'p1', team: allies.map(indexOf) }, { username: 'p2', team: enemies.map(indexOf) }];
    const match = { players, board: battle.buildInitialBoard(players, characters),
        chakraPools: { p1: pool(), p2: pool() }, economy: { turnCounts: { p1: 0, p2: 0 } }, pendingTurns: {} };
    Object.entries(match.board).forEach(([username, units]) => units.forEach((unit) => { unit.username = username; }));
    return match;
};
const cast = (match, username, slot, skillId, target) => {
    const skillIndex = characters[match.board[username][slot].rosterIndex].skills.findIndex((skill) => skill.id === skillId);
    match.pendingTurns[username] = { queueOrder: [slot], queuedByActorSlot: { [slot]: {
        skillIndex, targetSelection: target ? [{ username: target[0], slot: target[1] }] : [] } } };
    battle.resolvePendingTurnSkills({ match, actingUsername: username, characters });
};
const endTurn = (match, username) => {
    battle.tickStatusesForTurnEnd({ match, endingUsername: username });
    battle.tickCooldownsForTurnEnd({ match, endingUsername: username });
    match.economy.turnCounts[username] += 1;
};

test("Hayate's Fair Fight mark leaves the enemy when Hayate dies", () => {
    const match = matchFor(['gekko-hayate', 'tenten', 'baki'], ['gato', 'tenten', 'baki']);
    assert.ok(active(match.board.p2[0], 'gekko_hayate_fair_fight_mark'), 'marked at the start');
    match.board.p1[0].hp = 10;
    cast(match, 'p2', 0, 'gato-hired-help', ['p1', 0]);
    assert.equal(match.board.p1[0].alive, false);
    assert.equal(active(match.board.p2[0], 'gekko_hayate_fair_fight_mark'), undefined);
});

test('a passive mark stays while its owner lives, and one marked to outlast them stays after', () => {
    const match = matchFor(['gekko-hayate', 'tenten', 'baki'], ['gato', 'tenten', 'baki']);
    cast(match, 'p2', 0, 'gato-hired-help', ['p1', 0]);
    assert.equal(match.board.p1[0].alive, true);
    const mark = active(match.board.p2[0], 'gekko_hayate_fair_fight_mark');
    assert.ok(mark, 'still marked while Hayate lives');
    mark.metadata.keepAfterSourceDeath = true;
    match.board.p1[0].hp = 10;
    endTurn(match, 'p2');
    endTurn(match, 'p1');
    endTurn(match, 'p2');
    cast(match, 'p2', 0, 'gato-hired-help', ['p1', 0]);
    assert.equal(match.board.p1[0].alive, false);
    assert.ok(active(match.board.p2[0], 'gekko_hayate_fair_fight_mark'), 'kept by keepAfterSourceDeath');
});

test("Haku's Sacrifice shows that it fired: spent passive and a marker on the saved ally", () => {
    const match = matchFor(['tenten', 'haku', 'baki'], ['gato', 'tenten', 'baki']);
    const [tenten, haku] = match.board.p1;
    tenten.hp = 10;
    cast(match, 'p2', 0, 'gato-hired-help', ['p1', 0]);
    assert.equal(tenten.hp, 10, 'Tenten untouched');
    assert.equal(haku.hp, 80, 'Haku took the hit');
    const passive = haku.state.statuses.find((status) => status.metadata?.sacrificeFirstLethalAllyAttack);
    assert.equal(passive.metadata.spent, true);
    assert.match(passive.metadata.tooltipText, /is spent.*won't trigger again/);
    assert.deepEqual(statusDisplay.buildStatusChips(passive.metadata).map((chip) => chip.text), ['Spent']);
    const saved = active(tenten, 'sacrifice_saved');
    assert.ok(saved, 'saved ally is marked');
    assert.equal(saved.metadata.sourceSkillName, 'Sacrifice');
    endTurn(match, 'p2');
    assert.ok(active(tenten, 'sacrifice_saved'), "visible through Haku's team's turn");
    endTurn(match, 'p1');
    assert.equal(active(tenten, 'sacrifice_saved'), undefined, 'gone after it');
    // Spent: the next lethal hit lands.
    endTurn(match, 'p2');
    cast(match, 'p2', 0, 'gato-hired-help', ['p1', 0]);
    assert.equal(tenten.alive, false);
});

test('stun and protection chips are sent to players, and read clearly', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const list = source.match(/CLIENT_SAFE_STATUS_METADATA_KEYS = new Set\(\[([\s\S]*?)\n\]\);/)[1];
    const safe = new Set([...list.matchAll(/^\s*'([^']+)',\s*$/gm)].map((match) => match[1]));
    ['cannotUseNonStrategicSkills', 'cannotUseHelpfulSkills', 'unpierceableDamageReductionFlat',
        'nonAfflictionDamageDebuffFlat', 'spent'].forEach((key) => assert.ok(safe.has(key), key));
    const chips = (metadata) => statusDisplay.buildStatusChips(metadata).map((chip) => chip.text);
    assert.deepEqual(chips({ cannotUseNonStrategicSkills: true }), ['Non-Strategic skills stunned']);
    assert.deepEqual(chips({ cannotUseHelpfulSkills: true }), ['Helpful skills stunned']);
    assert.deepEqual(chips({ cannotUseSkillClasses: ['strategic'] }), ['Strategic skills stunned']);
});

test("Ino's Art of the Valentine adds up for each stun until Mind Transfer Feint is used", () => {
    const match = matchFor(['yamanaka-ino', 'tenten', 'baki'], ['gato', 'tenten', 'gato']);
    const ino = match.board.p1[0];
    const bonus = () => active(ino, 'yamanaka-ino-mind-transfer-feint_stun_bonus');
    cast(match, 'p1', 0, 'yamanaka-ino-mind-body-switch', ['p2', 0]);
    assert.equal(bonus().metadata.skillDamageBonuses['yamanaka-ino-mind-transfer-feint'], 5);
    for (let turn = 0; turn < 3; turn += 1) { endTurn(match, 'p1'); endTurn(match, 'p2'); }
    cast(match, 'p1', 0, 'yamanaka-ino-mind-body-switch', ['p2', 2]);
    assert.equal(bonus().metadata.skillDamageBonuses['yamanaka-ino-mind-transfer-feint'], 10);
    assert.equal(bonus().metadata.tooltipText, 'Mind Transfer Feint deals 10 additional damage on its next use.');
    endTurn(match, 'p1'); endTurn(match, 'p2');
    const target = match.board.p2[1];
    const before = target.hp;
    cast(match, 'p1', 0, 'yamanaka-ino-mind-transfer-feint', ['p2', 1]);
    assert.equal(before - target.hp, 30, '20 + 10 from two stuns');
    assert.equal(bonus(), undefined, 'spent on use');
});

test("Sand Sphere keeps its own effect: Gaara's Sand Flow passive stays the passive", () => {
    const match = matchFor(['gaara-of-the-desert', 'tenten', 'baki'], ['gato', 'tenten', 'baki']);
    const gaara = match.board.p1[0];
    const sandFlow = () => gaara.state.statuses.find((status) => status.id === 'gaara_of_the_desert_sand_flow');
    cast(match, 'p1', 0, 'gaara-of-the-desert-sand-binding-coffin', ['p2', 0]);
    assert.equal(sandFlow().sourceSkillId, null, 'Coffin adds stacks without taking over the passive');
    for (let turn = 0; turn < 2; turn += 1) { endTurn(match, 'p1'); endTurn(match, 'p2'); }
    cast(match, 'p1', 0, 'gaara-of-the-desert-sand-sphere');
    assert.equal(sandFlow().sourceSkillId, null);
    assert.equal(sandFlow().metadata.sandFlowStacks, 0, 'stacks spent');
    const sphere = active(gaara, 'gaara_sand_sphere');
    assert.equal(sphere.sourceSkillId, 'gaara-of-the-desert-sand-sphere');
    assert.ok(sphere.metadata.destructibleDefensePoints > 25, 'the sphere carries the scaled defense');
    assert.equal(sandFlow().metadata.destructibleDefensePoints, undefined, 'the passive does not');
});

test('Kakashi counts as Team 7 for the kids\' quests, and the migration adds him once', () => {
    const { applyTeam7KakashiQuest } = require('../services/team7KakashiQuest');
    const match = matchFor(['uzumaki-naruto', 'hatake-kakashi', 'baki'], ['gato', 'tenten', 'baki']);
    const quest = match.board.p1[0].state.statuses.find((status) => status.metadata?.awakening);
    assert.equal(quest.metadata.awakeningSkillUses, 1);
    const old = structuredClone(characters.find((character) => character.id === 'haruno-sakura'));
    old.passive.awakening.allyCharacterIdsProgress = ['uzumaki-naruto', 'uchiha-sasuke'];
    const migrated = applyTeam7KakashiQuest(old);
    assert.deepEqual(migrated.passive.awakening.allyCharacterIdsProgress, ['uzumaki-naruto', 'uchiha-sasuke', 'hatake-kakashi']);
    assert.equal(applyTeam7KakashiQuest(migrated), migrated, 'nothing to do the second time');
    assert.deepEqual({ ...migrated, passive: null }, { ...old, passive: null }, 'nothing else changes');
});
