// Character Editor status cards: a status that does several things reads as one card, with a
// sentence for each part a sentence knows and every other setting on its own line. Editing a part
// changes only that part's settings; the engine reads the edited status in a real (test bench) match.
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const S = require('../character-sentences');
const { runTestBench } = require('../services/testBench');
const { checkCharacter } = require('../character-builder-checks');
const { getBuilderCatalog } = require('../data/builder');

const clone = (value) => structuredClone(value);
const byId = (id) => live.find((character) => character.characterId === id);
const gaara = () => clone(byId('gaara-of-the-desert'));
const sandSphere = (character) => character.skills.find((skill) => skill.name === 'Sand Sphere').effects[0];

// Every status on the live roster that no single sentence reads, as [character, skill, effect].
function unreadStatuses() {
    const found = [];
    live.forEach((character) => {
        (character.skills || []).forEach((skill) => (skill.effects || []).forEach((effect) => {
            if (effect.type === 'apply_status' && !S.readEffect(effect)) found.push([character, skill, effect]);
        }));
        (character.startStatuses || []).forEach((spec) => {
            const effect = { type: 'apply_status', scope: 'self', ...spec };
            if (!S.readEffect(effect)) found.push([character, { name: 'starting status' }, effect]);
        });
    });
    return found;
}

test('cards: Sand Sphere reads as a status with a defense line and its other settings named', () => {
    const card = S.readStatusCard(sandSphere(gaara()));
    assert.equal(card.who, 'self');
    assert.equal(card.turns, 3);
    // Its retaliation ("enemies who use a skill on Gaara take 15 physical damage") and its defense read as parts.
    assert.deepEqual(card.parts.map((part) => part.sentence), ['retaliate', 'defense']);
    assert.equal(card.parts[1].values.amount, 25);
    assert.deepEqual(card.settings, ['scaleFromSourceStatusMetadata', 'onOwnerUseSkillTrigger', 'onOwnerUseSkillIdsAny']);
    // Every remaining setting has a plain label in the editor's catalog.
    const settings = getBuilderCatalog(live).statusSettings;
    card.settings.forEach((key) => assert.ok(settings[key] && settings[key].label, key));
});

test('cards: nearly every live status no single sentence reads opens as a card', () => {
    const statuses = unreadStatuses();
    const cards = statuses.filter(([, , effect]) => S.readStatusCard(effect));
    assert.ok(cards.length >= statuses.length - 2, `${statuses.length - cards.length} statuses still don't open as a card`);
    // Parts and settings together show every setting the status has, each once. Presentation and
    // timing settings (tooltip, helpful, "ends if the user dies"...) belong to the card's header.
    cards.forEach(([character, skill, effect]) => {
        const card = S.readStatusCard(effect);
        const shown = [...card.parts.flatMap((part) => part.keys), ...card.settings];
        assert.equal(new Set(shown).size, shown.length, `${character.name} / ${skill.name}: a setting is shown twice`);
        const expected = Object.keys(effect.metadata).filter((key) => !S.PRESENTATION_KEYS.includes(key));
        assert.deepEqual([...shown].sort(), [...expected].sort(), `${character.name} / ${skill.name}`);
    });
});

test('cards: rewriting any part without changes leaves every live status exactly as saved', () => {
    let parts = 0;
    unreadStatuses().forEach(([character, skill, saved]) => {
        const card = S.readStatusCard(saved);
        if (!card) return;
        card.parts.forEach((part, index) => {
            const effect = clone(saved);
            S.writeCardPart(effect, index, {}, S.contextFor(character, skill));
            assert.equal(JSON.stringify(effect), JSON.stringify(saved), `${character.name} / ${skill.name} / ${part.sentence}`);
            parts += 1;
        });
    });
    assert.ok(parts > 100, `only ${parts} parts were checked`);
});

test('cards: changing one part changes only that setting, and the battle uses the new number', () => {
    const character = gaara();
    const effect = sandSphere(character);
    const before = clone(effect);
    const skill = character.skills.find((entry) => entry.name === 'Sand Sphere');
    const defense = S.readStatusCard(effect).parts.findIndex((part) => part.sentence === 'defense');
    assert.ok(S.writeCardPart(effect, defense, { amount: 30 }, S.contextFor(character, skill)));
    assert.equal(effect.metadata.destructibleDefensePoints, 30);
    const changed = Object.keys({ ...before.metadata, ...effect.metadata })
        .filter((key) => JSON.stringify(before.metadata[key]) !== JSON.stringify(effect.metadata[key]));
    assert.deepEqual(changed, ['destructibleDefensePoints']);
    assert.deepEqual(Object.keys(effect.metadata), Object.keys(before.metadata), 'settings keep their saved order');
    assert.equal(effect.duration, 3);
    assert.equal(effect.scope, 'self');
    // The hand-written status tooltip has live numbers, so it follows the new amount.
    assert.match(effect.metadata.tooltipText || S.renderTemplate(effect.metadata.tooltipTextTemplate, effect.metadata), /30 destructible defense/);

    const result = runTestBench({ roster: live, character, allies: ['gaara-of-the-desert', 'haruno-sakura', 'uchiha-sasuke'],
        enemies: ['aburame-shino', 'nara-shikamaru', 'inuzuka-kiba'],
        steps: [{ do: 'cast', side: 'p1', slot: 0, skillId: skill.id, target: { side: 'p1', slot: 0 } }] });
    assert.ok(result.ok, result.error);
    const unit = result.frames[result.frames.length - 1].units.find((entry) => entry.side === 'p1' && entry.slot === 0);
    const status = unit.statuses.find((entry) => entry.id === effect.statusId);
    assert.ok(status, 'Sand Sphere is on Gaara');
    assert.match(status.text, /30 destructible defense/);
});

test('cards: a part can be added and removed, and the description includes the card', () => {
    const character = gaara();
    const effect = sandSphere(character);
    const skill = character.skills.find((entry) => entry.name === 'Sand Sphere');
    const ctx = S.contextFor(character, skill);
    const addable = S.cardAddable(effect).map((sentence) => sentence.id);
    assert.ok(addable.includes('reduction'), 'damage reduction can join Sand Sphere');
    assert.ok(!addable.includes('defense'), 'Sand Sphere already gives destructible defense');
    assert.ok(!addable.includes('stun'), 'a stun can not be on Gaara himself from his own helpful status');

    assert.ok(S.addCardPart(effect, 'reduction', ctx));
    const card = S.readStatusCard(effect);
    assert.deepEqual(card.parts.map((part) => part.sentence), ['reduction', 'retaliate', 'defense']);
    assert.equal(effect.metadata.damageReductionFlat, 10);
    assert.equal(S.describeCard(effect, ctx), 'Gaara gains 10 damage reduction for 3 turns. For 3 turns, enemies who use a skill on Gaara take 15 physical damage. ' +
        'Gaara gains 25 points of destructible defense for 3 turns.');
    assert.match(S.describeSkill(skill, character), /Gaara gains 10 damage reduction for 3 turns\./);

    assert.ok(S.removeCardPart(effect, 0));
    assert.equal(effect.metadata.damageReductionFlat, undefined);
    assert.deepEqual(S.readStatusCard(effect).parts.map((part) => part.sentence), ['retaliate', 'defense']);
    const problems = checkCharacter(character, { catalog: getBuilderCatalog(live), roster: live }).filter((issue) => issue.level === 'error');
    assert.deepEqual(problems, []);
});

test('cards: a plain status line grows into a card, and its own tooltip follows its parts', () => {
    const character = gaara();
    const ctx = { ...S.contextFor(character), newStatusId: (id) => `test_${id}` };
    const effect = S.BY_ID.defense.create({ ...S.defaults('defense'), who: 'self', amount: 20, turns: 2 }, ctx);
    assert.ok(S.readEffect(effect), 'starts as one plain line');
    assert.ok(S.addCardPart(effect, 'reduction', ctx));
    assert.equal(S.readEffect(effect), null, 'now a card');
    assert.deepEqual(S.readStatusCard(effect).parts.map((part) => part.sentence), ['reduction', 'defense']);
    assert.match(effect.metadata.tooltipText, /destructible defense/);
    assert.match(effect.metadata.tooltipText, /reduc/i);
    assert.ok(S.removeCardPart(effect, 0, ctx));
    assert.ok(S.readEffect(effect), 'back to one plain line');
    assert.doesNotMatch(effect.metadata.tooltipText, /reduc/i);

    // A reworded tooltip is never rewritten.
    effect.metadata.tooltipText = 'Sand armour.';
    assert.ok(S.addCardPart(effect, 'reduction', ctx));
    assert.equal(effect.metadata.tooltipText, 'Sand armour.');
});

test('cards: lines name characters by their given name', () => {
    assert.equal(S.contextFor(byId('gaara-of-the-desert')).name, 'Gaara');
    assert.equal(S.contextFor({ name: 'Hatake Kakashi (S)' }).name, 'Kakashi');
    assert.equal(S.contextFor({ name: 'Uzumaki Naruto' }).name, 'Naruto');
    assert.equal(S.contextFor({ name: 'Sasori of the Red Sand' }).name, 'Sasori');
    assert.equal(S.contextFor({ name: 'Cursed Seal Sasuke Lv. 2' }).name, 'Sasuke');
    assert.equal(S.contextFor({ name: 'Sandaime Hokage' }).name, 'Sandaime');
    assert.equal(S.contextFor({ name: 'Kisame Body Double' }).name, 'Kisame');
    assert.equal(S.contextFor({ name: 'Zōri & Waraji' }).name, 'Zōri & Waraji');
});
