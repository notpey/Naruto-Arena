const { test } = require('node:test');
const assert = require('node:assert/strict');
const server = require('../server.js');

test('news posts keep text, divider and picture blocks and drop unsafe pictures', () => {
    const post = server.serializeNewsPost({
        title: 'Update',
        blocks: [
            { type: 'paragraph', text: '## Heading' },
            { type: 'divider' },
            { type: 'image', url: 'https://i.imgur.com/abc.png', caption: 'Road to Ninja' },
            { type: 'image', url: 'javascript:alert(1)' },
            { type: 'mystery', text: 'dropped' },
            { type: 'paragraph', text: '   ' },
        ],
    });
    assert.deepEqual(post.blocks, [
        { type: 'paragraph', text: '## Heading' },
        { type: 'divider', text: '' },
        { type: 'image', url: 'https://i.imgur.com/abc.png', caption: 'Road to Ninja' },
    ]);
});

test('a new character block takes the name and portrait from the roster and keeps its own description', () => {
    const [block] = server.serializeNewsPost({
        title: 'Release',
        blocks: [{ type: 'release', characterId: 'yashamaru', characterName: 'Wrong Name', description: ' Our words. ', note: 'Unlock note' }],
    }).blocks;
    assert.equal(block.type, 'release');
    assert.equal(block.characterName, 'Yashamaru');
    assert.match(block.facePicture, /^https:\/\//);
    assert.equal(block.description, 'Our words.');
    assert.equal(block.note, 'Unlock note');
});

test('a character change block resolves skills and the passive from the roster', () => {
    const [block] = server.serializeNewsPost({
        title: 'Balance',
        blocks: [{
            type: 'changes',
            characterId: 'yashamaru',
            tag: 'BUFF',
            why: 'He needed help.',
            skills: [
                { skillId: 'passive', text: 'Damage: 25 -> 30' },
                { skillId: 'yashamaru-flying-kunais', skillName: 'Old name', text: 'Cooldown: 1 -> 0' },
                { skillId: 'general', text: 'Bug fix: tooltip' },
                { skillId: 'yashamaru-play-along', text: '   ' },
            ],
        }],
    }).blocks;
    assert.equal(block.characterName, 'Yashamaru');
    assert.equal(block.tag, 'buff');
    assert.equal(block.why, 'He needed help.');
    assert.deepEqual(block.skills.map((skill) => [skill.skillId, skill.skillName]), [
        ['passive', 'Explosive Purpose'],
        ['yashamaru-flying-kunais', 'Flying Kunais'],
        ['general', 'General'],
    ]);
    assert.match(block.skills[0].skillimage, /^https:\/\//);
});

test('a change block for a character no longer listed keeps the saved name and skills', () => {
    const [block] = server.serializeNewsPost({
        title: 'Old',
        blocks: [{
            type: 'changes', characterId: 'not-a-character', characterName: 'Someone', tag: 'weird',
            skills: [{ skillId: 'x', skillName: 'Some Skill', skillimage: 'https://i.imgur.com/x.png', text: 'Changed' }],
        }],
    }).blocks;
    assert.equal(block.characterName, 'Someone');
    assert.equal(block.tag, '');
    assert.deepEqual(block.skills, [{ skillId: 'x', skillName: 'Some Skill', skillimage: 'https://i.imgur.com/x.png', text: 'Changed' }]);
});
