// When Sandaime's Enma Assist saves him, he shows a 1-turn "Enma Assist" status so both players
// can see it happened. Display only: the passive plays as before.
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const { addEnmaAssistIndicator } = require('../server.js');
const { runTestBench } = require('../services/testBench');

const sandaime = () => live.find((character) => character.characterId === 'sandaime-hokage');
const TRIGGERED = 'sandaime_hokage_enma_assist_triggered';
const enmaRule = (character) => character.skills.find((skill) => skill.id === 'sandaime-hokage-summoning-enma')
    .effects.find((effect) => effect.statusId === 'sandaime_hokage_enma_assist').metadata.rules[0];

test('Enma Assist: the migration adds the indicator once, and the code roster already has it', () => {
    const current = sandaime();
    const before = JSON.parse(JSON.stringify(current));
    const rule = enmaRule(before);
    rule.do = rule.do.filter((action) => action.statusId !== TRIGGERED);
    const migrated = addEnmaAssistIndicator(before);
    assert.deepEqual(enmaRule(migrated), enmaRule(current));
    assert.deepEqual(addEnmaAssistIndicator(migrated), migrated, 'running it again changes nothing');
    assert.deepEqual(addEnmaAssistIndicator(current), current);
});

test('Enma Assist: Sandaime survives a killing blow and shows that Enma saved him for 1 turn', () => {
    const end = { do: 'endTurn' };
    const result = runTestBench({ roster: live, character: sandaime(),
        allies: ['sandaime-hokage', 'tsunade', 'shizune'], enemies: ['uchiha-sasuke', 'haku', 'ebisu'], steps: [
            { do: 'cast', side: 'p1', slot: 0, skillId: 'sandaime-hokage-summoning-enma' }, end,
            { do: 'setHealth', side: 'p1', slot: 0, hp: 5 },
            { do: 'cast', side: 'p2', slot: 0, skillId: 'uchiha-sasuke-shadow-shuriken-technique', target: { side: 'p1', slot: 0 } },
            end, end,
        ] });
    assert.equal(result.ok, true, result.error);
    const unit = (frame) => frame.units.find((entry) => entry.side === 'p1' && entry.slot === 0);
    const shows = (frame) => unit(frame).statuses.some((status) => status.id === TRIGGERED);
    const [hit, ownTurn, after] = result.frames.slice(-3);
    assert.equal(unit(hit).hp, 20, 'healed back to 20');
    assert.ok(shows(hit), 'shown on the turn it happened');
    assert.ok(shows(ownTurn), 'and through Sandaime\'s next turn');
    assert.ok(!shows(after), 'then it ends');
    assert.ok(!unit(hit).statuses.some((status) => status.id === 'sandaime_hokage_enma_assist'), 'Enma Assist is used up');
});
