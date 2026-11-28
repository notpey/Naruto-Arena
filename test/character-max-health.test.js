// Character maximum health (character.maxHealth) and passive starting health (passive.startingHealth),
// both set in the ACP Character Editor. Characters start at full health unless the passive says otherwise.
const assert = require('node:assert/strict');
const test = require('node:test');
const battle = require('../battleLogic');
const live = require('../data/characters');
const { validateCharacterPayload } = require('../services/characterValidation');
const { checkCharacter } = require('../character-builder-checks');
const { getBuilderCatalog } = require('../data/builder');
const { runTestBench } = require('../services/testBench');

const clone = (value) => structuredClone(value);
const byId = (id) => live.find((character) => character.characterId === id);
const indexOf = (roster, id) => roster.findIndex((character) => character.characterId === id);
const boardFor = (roster, ids) => battle.buildInitialBoard([{ username: 'a', team: ids.map((id) => indexOf(roster, id)) }], roster).a;
const withCharacter = (character) => live.map((entry) => (entry.characterId === character.characterId ? character : entry));

test('characters without a maximum health start at 100 of 100', () => {
    const units = boardFor(live, ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke']);
    units.forEach((unit) => { assert.equal(unit.hp, 100); assert.equal(unit.hpCap, 100); });
});

test('a character with maximum health 80 starts full at 80, and healing stops at 80', () => {
    const naruto = clone(byId('uzumaki-naruto'));
    naruto.maxHealth = 80;
    const roster = withCharacter(naruto);
    const [unit] = boardFor(roster, ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke']);
    assert.equal(unit.hpCap, 80);
    assert.equal(unit.hp, 80);
    unit.hp = 70;
    battle.applyHealToUnit(unit, 50);
    assert.equal(unit.hp, 80);
});

test('a passive starting health starts the character below full', () => {
    const naruto = clone(byId('uzumaki-naruto'));
    naruto.maxHealth = 120;
    naruto.passive.startingHealth = 60;
    const [unit] = boardFor(withCharacter(naruto), ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke']);
    assert.equal(unit.hpCap, 120);
    assert.equal(unit.hp, 60);
    // A starting health above the maximum just means full health.
    naruto.passive.startingHealth = 500;
    assert.equal(boardFor(withCharacter(naruto), ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke'])[0].hp, 120);
});

test('maximum health and allied max-health bonuses add together', () => {
    const giver = live.find((character) => character?.passive?.alliedCharacterTagMaxHealthBonus);
    if (!giver) return; // no live passive grants allies max health
    const { tag, amount } = giver.passive.alliedCharacterTagMaxHealthBonus;
    const ally = clone(live.find((character) => character.characterId !== giver.characterId && (character.tags || []).includes(tag)));
    ally.maxHealth = 80;
    const roster = withCharacter(ally);
    const filler = live.find((character) => ![giver.characterId, ally.characterId].includes(character.characterId));
    const units = boardFor(roster, [giver.characterId, ally.characterId, filler.characterId]);
    assert.equal(units[1].hpCap, 80 + Number(amount));
    assert.equal(units[1].hp, units[1].hpCap);
});

test('the test bench caps set health at the unit\'s own maximum and reports it', () => {
    const naruto = clone(byId('uzumaki-naruto'));
    naruto.maxHealth = 80;
    const result = runTestBench({ roster: live, character: naruto, allies: ['uzumaki-naruto', 'haruno-sakura', 'inuzuka-kiba'],
        enemies: ['uchiha-sasuke', 'aburame-shino', 'nara-shikamaru'], steps: [{ do: 'setHealth', side: 'p1', slot: 0, hp: 100 }] });
    const unit = result.frames.at(-1).units.find((entry) => entry.side === 'p1' && entry.slot === 0);
    assert.equal(unit.maxHp, 80);
    assert.equal(unit.hp, 80);
});

test('saving refuses health values the engine can\'t use; the editor checks explain them', () => {
    const base = clone(byId('uzumaki-naruto'));
    assert.deepEqual(validateCharacterPayload({ ...base, maxHealth: 80 }), []);
    assert.match(validateCharacterPayload({ ...base, maxHealth: 0 }).join(' '), /Maximum health/);
    assert.match(validateCharacterPayload({ ...base, maxHealth: 80.5 }).join(' '), /Maximum health/);
    assert.match(validateCharacterPayload({ ...base, maxHealth: '80' }).join(' '), /Maximum health/);
    assert.match(validateCharacterPayload({ ...base, passive: { ...base.passive, startingHealth: -5 } }).join(' '), /Starting health/);

    const catalog = getBuilderCatalog(live);
    assert.ok(catalog.characterFields.maxHealth);
    assert.ok(catalog.passiveFields.startingHealth);
    const checks = (character) => checkCharacter(character, { catalog, roster: live });
    assert.deepEqual(checks({ ...base, maxHealth: 80, passive: { ...base.passive, startingHealth: 50 } }), []);
    assert.ok(checks({ ...base, maxHealth: 0 }).some((issue) => issue.level === 'error' && /Maximum health/.test(issue.message)));
    assert.ok(checks({ ...base, maxHealth: 80, passive: { ...base.passive, startingHealth: 90 } })
        .some((issue) => issue.level === 'warning' && /starts at full health/.test(issue.message)));
});
