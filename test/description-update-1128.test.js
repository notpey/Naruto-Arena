const { test } = require('node:test');
const assert = require('node:assert/strict');

const characters = require('../data/characters');
const {
    DESCRIPTION_UPDATE_1128_CHARACTER_IDS,
    applyDescriptionUpdate1128,
} = require('../services/descriptionUpdate1128');

const byId = (id) => characters.find((character) => character.characterId === id);

test('the description rewrite copies only descriptions and keeps every other live edit', () => {
    const seed = byId('uchiha-sasuke');
    const live = structuredClone(seed);
    live.skills.forEach((skill) => { skill.skilldescription = 'Old text.'; });
    live.passive.description = 'Old passive text.';
    live.skills[2].skillimage = 'https://example.invalid/admin-art.png';
    live.skills[2].cooldown = 7;
    live.name = 'Admin Edited Name';

    const migrated = applyDescriptionUpdate1128(live, seed);
    assert.equal(migrated.skills[2].skilldescription, seed.skills[2].skilldescription);
    assert.equal(migrated.passive.description, seed.passive.description);
    assert.equal(migrated.skills[2].skillimage, 'https://example.invalid/admin-art.png');
    assert.equal(migrated.skills[2].cooldown, 7);
    assert.equal(migrated.name, 'Admin Edited Name');
    // Sasuke Evasion's text did not change in the rewrite, so it is left as stored.
    assert.equal(migrated.skills[3].skilldescription, 'Old text.');
    assert.deepEqual(applyDescriptionUpdate1128(migrated, seed), migrated, 'a second run changes nothing');
});

test('every character in the rewrite already carries the new text in its file', () => {
    assert.equal(DESCRIPTION_UPDATE_1128_CHARACTER_IDS.length, 46);
    DESCRIPTION_UPDATE_1128_CHARACTER_IDS.forEach((id) => {
        const current = byId(id);
        assert.ok(current, `${id} is in the roster`);
        assert.deepEqual(applyDescriptionUpdate1128(current, current), current, `${id} file matches`);
    });
    assert.equal(applyDescriptionUpdate1128(byId('hyuuga-hanabi'), byId('hyuuga-hanabi')), byId('hyuuga-hanabi'),
        'characters outside the rewrite are untouched');
});
