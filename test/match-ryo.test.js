const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveMatchRyo, resolveEliteBounty, readMatchPerformance } = require('../services/matchRyo');

const typical = { hasWinner: true, opponentLevel: 20, turns: 10 };

test('a ladder win pays base, opponent level, turns and knockouts', () => {
    const { ryo, parts } = resolveMatchRyo({ ...typical, didWin: true, knockouts: 3 });
    // 300 + 20*4 + 10*15 + 3*50
    assert.equal(ryo, 680);
    assert.deepEqual(parts.map((part) => part.label), ['Victory', 'Opponent level 20', '10 turns', '3 knockouts']);
    assert.equal(parts.reduce((sum, part) => sum + part.ryo, 0), ryo);
});

test('a ladder loss pays less, but still rewards fighting on', () => {
    // 100 + 20*2 + 10*10 + 1*50
    assert.equal(resolveMatchRyo({ ...typical, didWin: false, knockouts: 1 }).ryo, 290);
});

test('a higher-level opponent pays more', () => {
    const low = resolveMatchRyo({ ...typical, didWin: true, opponentLevel: 5 }).ryo;
    const high = resolveMatchRyo({ ...typical, didWin: true, opponentLevel: 60 }).ryo;
    assert.equal(high - low, 55 * 4);
});

test('turn pay stops at 20 turns', () => {
    const twenty = resolveMatchRyo({ ...typical, didWin: true, turns: 20 }).ryo;
    assert.equal(resolveMatchRyo({ ...typical, didWin: true, turns: 60 }).ryo, twenty);
});

test('quick battles pay 70% of the ladder amount', () => {
    assert.equal(resolveMatchRyo({ ...typical, mode: 'quick', didWin: true, knockouts: 3 }).ryo, 476);
});

test('a game under 5 turns pays only part, so instant surrenders are not worth farming', () => {
    const full = resolveMatchRyo({ ...typical, didWin: false, turns: 5 }).ryo;
    const instant = resolveMatchRyo({ ...typical, didWin: false, turns: 1 }).ryo;
    assert.ok(instant <= full / 4);
    assert.ok(resolveMatchRyo({ ...typical, didWin: true, turns: 0 }).ryo < 100);
});

test('a game with no winner pays nothing', () => {
    assert.deepEqual(resolveMatchRyo({ ...typical, hasWinner: false, didWin: false }), { ryo: 0, parts: [] });
});

test('an elite win doubles the match pay and adds the bounty, half again when flawless', () => {
    const normal = resolveMatchRyo({ ...typical, didWin: true, knockouts: 3 }).ryo;
    const bounty = resolveEliteBounty(20);
    assert.equal(bounty, 2000);
    assert.equal(resolveMatchRyo({ ...typical, didWin: true, knockouts: 3, elite: { bounty } }).ryo, normal * 2 + bounty);
    assert.equal(resolveMatchRyo({ ...typical, didWin: true, knockouts: 3, flawless: true, elite: { bounty } }).ryo, normal * 2 + bounty * 1.5);
    assert.equal(
        resolveMatchRyo({ ...typical, didWin: false, elite: { bounty } }).ryo,
        resolveMatchRyo({ ...typical, didWin: false }).ryo,
        'an elite loss pays like an ordinary loss'
    );
});

test('match performance reads turns, knockouts and losses from the board', () => {
    const match = {
        players: [{ username: 'a' }, { username: 'b' }],
        economy: { turnCounts: { a: 9, b: 8 } },
        board: {
            a: [{ hp: 40 }, { hp: 100 }, { hp: 5 }],
            b: [{ hp: 0 }, { alive: false, hp: 10 }, { hp: 30 }],
        },
    };
    assert.deepEqual(readMatchPerformance(match, 'a'), { turns: 9, knockouts: 2, flawless: true });
    assert.deepEqual(readMatchPerformance(match, 'b'), { turns: 8, knockouts: 0, flawless: false });
});
