// Nov 30: Kidōmaru, Shodai Hokage, Cursed Seal Sasuke Lv. 2, Kisame and delayed damage, and the
// engine settings they use. Played on the test bench with the code roster (which carries the fixes).
const assert = require('node:assert/strict');
const test = require('node:test');
const live = require('../data/characters');
const { applyDataFixes1130, DATA_FIXES_1130_CHARACTER_IDS } = require('../services/dataFixes1130');
const { runTestBench } = require('../services/testBench');

const byId = (id) => live.find((character) => character.characterId === id);
const ENEMIES = ['inuzuka-kiba', 'rock-lee', 'aburame-shino'];
const play = (id, steps, allies = [id, 'haruno-sakura', 'uchiha-sasuke'], enemies = ENEMIES) => {
    const result = runTestBench({ roster: live, character: byId(id), allies, enemies, steps });
    assert.ok(result.ok, result.error);
    return result.frames;
};
const unit = (frame, side, slot) => frame.units.find((entry) => entry.side === side && entry.slot === slot);
const last = (frames) => frames[frames.length - 1];
const cast = (side, slot, skillId, target) => ({ do: 'cast', side, slot, skillId, ...(target ? { target } : {}) });
const END = { do: 'endTurn' };
const garouga = byId('inuzuka-kiba').skills.find((skill) => skill.name === 'Garouga').id;

test('Nov 30 fixes: running the migration again changes nothing', () => {
    DATA_FIXES_1130_CHARACTER_IDS.forEach((id) => {
        assert.deepEqual(applyDataFixes1130(structuredClone(byId(id))), byId(id), id);
    });
    // Characters outside the list are never touched.
    assert.equal(applyDataFixes1130(byId('uzumaki-naruto')), byId('uzumaki-naruto'));
});

test('Nov 30 fixes: Kidōmaru\'s Golden Kunai Trap turns back into Tangled Trap and freezes whoever sets it off', () => {
    const golden = byId('kidomaru').skills.find((skill) => skill.id === 'kidomaru-golden-kunai-trap');
    assert.ok(golden.effects.some((effect) => effect.type === 'remove_status' && effect.statusId === 'kidomaru_tangled_trap_transform'));
    assert.ok(!golden.effects.some((effect) => effect.metadata?.skillReplacements), 'no swap back, so the slot never sticks');
    const rain = byId('kidomaru').skills.find((skill) => skill.id === 'kidomaru-rain-of-spiders');
    assert.equal(rain.effects.length, 3, 'Rain of Spiders puts both traps on every enemy');
});

test('Nov 30 fixes: Tree Strangulation stuns on the second turn; Jutsu of Life heals allies with defense', () => {
    const stun = play('shodai-hokage', [cast('p1', 0, 'shodai-hokage-tree-strangulation', { side: 'p2', slot: 0 }), END,
        cast('p2', 0, garouga, { side: 'p1', slot: 1 }), END, END, cast('p2', 0, garouga, { side: 'p1', slot: 1 })]);
    assert.ok(!stun[3].note, 'Kiba acts on his first turn');
    assert.match(last(stun).note, /stunned/, 'and is stunned on his second');

    const heal = play('shodai-hokage', [{ do: 'setHealth', side: 'p1', slot: 0, hp: 50 }, { do: 'setHealth', side: 'p1', slot: 1, hp: 50 },
        cast('p1', 0, 'shodai-hokage-tree-wave-destruction', { side: 'p2', slot: 0 }), END]);
    assert.equal(unit(last(heal), 'p1', 0).hp, 55, 'Shodai has destructible defense: he heals 5');
    assert.equal(unit(last(heal), 'p1', 1).hp, 50, 'Sakura has none: she does not');
});

test('Nov 30 fixes: Dark Void seals the enemy off from every skill but Corrupted Chidori, which completes the quest', () => {
    const sakuraKick = byId('haruno-sakura').skills[0].id;
    const frames = play('cursed-seal-sasuke-lvl-2-v2', [
        cast('p1', 0, 'cursed-seal-sasuke-lvl-2-v2-dark-void', { side: 'p2', slot: 0 }),
        cast('p1', 1, sakuraKick, { side: 'p2', slot: 0 }), END, END,
        cast('p1', 0, 'cursed-seal-sasuke-lvl-2-v2-corrupted-chidori', { side: 'p2', slot: 0 })]);
    assert.match(frames[2].note, /can't target Inuzuka Kiba/);
    assert.ok(unit(last(frames), 'p2', 0).hp < 100, 'Corrupted Chidori reaches him');
    assert.ok(unit(last(frames), 'p1', 0).statuses.some((status) => status.turns === 'permanent' && /chakra each turn/.test(status.text)),
        'the quest reward: a chakra each turn for the rest of the match');
});

test('Nov 30 fixes: Samehada\'s bleed ends when the enemy is healed', () => {
    const healing = byId('haruno-sakura').skills.find((skill) => (skill.effects || []).some((effect) => effect.type === 'heal'));
    const frames = play('hoshigaki-kisame', [cast('p1', 0, 'hoshigaki-kisame-samehada-slash', { side: 'p2', slot: 0 }), END,
        cast('p2', 0, healing.id, { side: 'p2', slot: 0 })], ['hoshigaki-kisame', 'uchiha-sasuke', 'rock-lee'], ['haruno-sakura', 'inuzuka-kiba', 'aburame-shino']);
    assert.ok(unit(frames[2], 'p2', 0).statuses.some((status) => /affliction damage each turn/.test(status.text)), 'bleeding');
    assert.ok(!unit(last(frames), 'p2', 0).statuses.some((status) => /affliction damage each turn/.test(status.text)), 'healed: the bleed ends');
});

test('Nov 30 fixes: damage that lands later uses the user\'s damage bonuses', () => {
    const frames = play('kimimaro', [cast('p1', 0, 'kimimaro-harden-bones'), END, END, cast('p1', 0, 'kimimaro-dance-of-the-camellia'), END, END, END]);
    assert.equal(unit(last(frames), 'p2', 0).hp, 85, 'Dance of the Camellia\'s 10 plus Harden Bones\' 5');
});
