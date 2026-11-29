// The Nov 29 data fixes (services/dataFixes1129.js): Orochimaru's Manda, the Gaaras' ongoing
// classes and Kid Gaara's tooltip, and Shikamaru's mark icon. They change only the fixed fields,
// keep every other admin edit, and are safe to run twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyDataFixes1129, DATA_FIXES_1129_CHARACTER_IDS } = require('../services/dataFixes1129');
const { sandbox, character } = require('./helpers/sandbox');
const S = require('../character-sentences');

// The four characters as they were on live before the fix (only the parts the fix touches matter).
const liveBefore = {
    orochimaru: { characterId: 'orochimaru', name: 'Orochimaru', facePicture: '/edited-by-admin.png', skills: [
        { id: 'orochimaru-kusanagi', name: 'Kusanagi', cooldown: 0, effects: [{ type: 'damage', amount: 25, scope: 'target' }] },
        { id: 'orochimaru-major-summoning-manda', name: 'Major Summoning: Manda', cooldown: 0, maxUses: 1, effects: [
            { type: 'damage', amount: 45, scope: 'target' },
            { type: 'gain_chakra', amount: 1, chakraType: 'random' },
            { type: 'apply_status', statusId: 'orochimaru_major_summoning_manda_boost', duration: 99, scope: 'self',
                metadata: { helpful: true, tooltipText: 'This character deals 10 additional damage.', damageBonusFlat: 10 } }] }] },
    'kid-gaara': { characterId: 'kid-gaara', name: 'Kid Gaara', skills: [
        { id: 'kid-gaara-controlled-sand-binding', classes: ['Physical', 'Control'], effects: [
            { type: 'apply_status', statusId: 'binding_later', duration: 1, scope: 'target', metadata: { harmful: true, onExpireEffects: [] } }] },
        { id: 'kid-gaara-sand-dome', classes: ['Strategic', 'Instant'], effects: [
            { type: 'apply_status', statusId: 'dome', duration: 1, scope: 'all-allies', metadata: { helpful: true, afflictionDefensePoints: 10,
                tooltipTextTemplate: 'This character has {afflictionDefensePoints} affliction defense: it absorbs affliction damage.',
                tooltipText: 'This character has 20 affliction defense: it absorbs affliction damage.' } }] }] },
    'rehabilitated-gaara': { characterId: 'rehabilitated-gaara', skills: [
        { id: 'sand-mastery', classes: ['Chakra', 'Action'], effects: [
            { type: 'apply_status', statusId: 'mastery', duration: 3, scope: 'target', metadata: { harmful: true, turnEndDamage: 10 } }] }] },
    'nara-shikamaru': { characterId: 'nara-shikamaru', passive: { name: 'Ninja Tactics', icon: '/new-icon.png', description: 'Marks.',
        startApplyStatusToRandomEnemy: { statusId: 'mark', duration: 99, metadata: { harmful: true, statusIcon: '/old-icon.png', tooltipText: 'Marked.' } } },
        skills: [] },
};

test('each fix changes only what it fixes, and running it twice changes nothing more', () => {
    DATA_FIXES_1129_CHARACTER_IDS.forEach((id) => {
        const once = applyDataFixes1129(structuredClone(liveBefore[id]));
        assert.deepEqual(applyDataFixes1129(structuredClone(once)), once, `${id} is safe to run twice`);
    });
    const oro = applyDataFixes1129(structuredClone(liveBefore.orochimaru));
    assert.equal(oro.facePicture, '/edited-by-admin.png', 'admin edits are kept');
    assert.deepEqual(oro.skills[0], liveBefore.orochimaru.skills[0], 'Kusanagi itself is untouched');
    const manda = oro.skills[1];
    assert.equal(manda.maxUses, 1);
    assert.equal(manda.effects.some((effect) => effect.type === 'gain_chakra'), false, 'no more one-time chakra');
    assert.deepEqual(manda.effects.find((effect) => effect.statusId === 'orochimaru_manda_chakra_gain').metadata.turnEndGainChakra, { chakraType: 'random', amount: 1 });
    const boost = manda.effects.find((effect) => effect.statusId === 'orochimaru_major_summoning_manda_boost').metadata;
    assert.deepEqual(boost.skillDamageBonuses, { 'orochimaru-kusanagi': 10 });
    assert.equal(boost.damageBonusFlat, undefined);
    assert.equal(boost.tooltipText, 'Kusanagi deals 10 additional damage.');

    const kid = applyDataFixes1129(structuredClone(liveBefore['kid-gaara']));
    assert.equal(kid.skills[0].effects[0].metadata.ongoingClass, 'control');
    assert.equal(kid.skills[1].effects[0].metadata.ongoingClass, undefined, 'Instant skills get no ongoing class');
    assert.equal(kid.skills[1].effects[0].metadata.tooltipText, 'This character has 10 affliction defense: it absorbs affliction damage.');
    assert.equal(applyDataFixes1129(structuredClone(liveBefore['rehabilitated-gaara'])).skills[0].effects[0].metadata.ongoingClass, 'action');
    const shika = applyDataFixes1129(structuredClone(liveBefore['nara-shikamaru']));
    assert.equal(shika.passive.startApplyStatusToRandomEnemy.metadata.statusIcon, '/new-icon.png');
    assert.equal(shika.passive.startApplyStatusToRandomEnemy.metadata.tooltipText, 'Marked.');
    assert.deepEqual(applyDataFixes1129({ characterId: 'someone-else', x: 1 }), { characterId: 'someone-else', x: 1 });
});

test('fixed Orochimaru plays as described: chakra every turn and +10 on Kusanagi only', () => {
    const oro = applyDataFixes1129(structuredClone(liveBefore.orochimaru));
    const other = character('dummy', [{ id: 'jab', effects: [{ type: 'damage', amount: 10, scope: 'target' }] }]);
    const roster = [character('orochimaru', oro.skills), other];
    const s = sandbox(roster, { p1: ['orochimaru'], p2: ['dummy'] }, { chakra: 0 });
    s.cast('p1', 0, 'orochimaru-major-summoning-manda', ['p2', 0]).endTurn('p1');
    assert.equal(s.chakra('p1'), 1);
    s.endTurn('p2').endTurn('p1');
    assert.equal(s.chakra('p1'), 2, 'one more each turn');
    s.unit('p2').hp = 100;
    s.cast('p1', 0, 'orochimaru-kusanagi', ['p2', 0]);
    assert.equal(s.hp('p2'), 65, 'Kusanagi 25 + 10');
    // The fixed Manda line reads in the editor as its sentences.
    assert.equal(S.readEffect(oro.skills[1].effects.find((effect) => effect.statusId === 'orochimaru_manda_chakra_gain')).sentence, 'gainChakraEachTurn');
    assert.equal(S.readEffect(oro.skills[1].effects.find((effect) => effect.statusId === 'orochimaru_major_summoning_manda_boost')).sentence, 'skillBoost');
});
