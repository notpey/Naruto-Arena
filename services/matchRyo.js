// Ryo paid at the end of a ladder or quick battle.
//
// A game pays a base for the result, plus a bonus for the opponent's ladder level, for each
// turn the player took (capped), and for each enemy character the player defeated.
// Quick battles pay a share of the ladder amount. Very short games (an instant surrender)
// pay only part, so queueing and surrendering is never worth more than playing.
// Elite encounters pay double for a win plus a bounty, and the bounty grows when the player
// wins without losing a character.
const MATCH_RYO = {
    winBase: 300,
    lossBase: 100,
    winPerOpponentLevel: 4,
    lossPerOpponentLevel: 2,
    winPerTurn: 15,
    lossPerTurn: 10,
    turnCap: 20,
    perKnockout: 50,
    fullPayTurns: 5,
    quickShare: 0.7,
    eliteWinMultiplier: 2,
    bountyBase: 1500,
    bountyPerLevel: 25,
    flawlessBountyShare: 0.5,
};

const MAX_LEVEL = 80;
const clampInt = (value, min, max) => Math.max(min, Math.min(max, Math.floor(Number(value) || 0)));

// The bounty an elite boss carries. Bosses fight at the player's level.
const resolveEliteBounty = (bossLevel) =>
    MATCH_RYO.bountyBase + MATCH_RYO.bountyPerLevel * clampInt(bossLevel, 1, MAX_LEVEL);

// Returns { ryo, parts }: the total and the lines that make it up, for the battle-end screen.
const resolveMatchRyo = ({
    mode = 'ladder',
    didWin = false,
    hasWinner = false,
    opponentLevel = 1,
    turns = 0,
    knockouts = 0,
    flawless = false,
    elite = null,
} = {}) => {
    if (!hasWinner) return { ryo: 0, parts: [] };
    const level = clampInt(opponentLevel, 1, MAX_LEVEL);
    const turnCount = clampInt(turns, 0, 1000);
    const paidTurns = Math.min(turnCount, MATCH_RYO.turnCap);
    const kos = clampInt(knockouts, 0, 3);

    let parts = [
        { label: didWin ? 'Victory' : 'Defeat', ryo: didWin ? MATCH_RYO.winBase : MATCH_RYO.lossBase },
        { label: `Opponent level ${level}`, ryo: level * (didWin ? MATCH_RYO.winPerOpponentLevel : MATCH_RYO.lossPerOpponentLevel) },
        { label: `${turnCount} ${turnCount === 1 ? 'turn' : 'turns'}`, ryo: paidTurns * (didWin ? MATCH_RYO.winPerTurn : MATCH_RYO.lossPerTurn) },
        { label: `${kos} ${kos === 1 ? 'knockout' : 'knockouts'}`, ryo: kos * MATCH_RYO.perKnockout },
    ];

    let scale = 1;
    if (mode === 'quick') scale *= MATCH_RYO.quickShare;
    if (turnCount < MATCH_RYO.fullPayTurns) scale *= Math.max(turnCount, 1) / MATCH_RYO.fullPayTurns;
    if (elite && didWin) scale *= MATCH_RYO.eliteWinMultiplier;
    parts = parts
        .map((part) => ({ ...part, ryo: Math.round(part.ryo * scale) }))
        .filter((part) => part.ryo > 0);

    if (elite && didWin) {
        const bounty = Number(elite.bounty) || resolveEliteBounty(level);
        parts.push({ label: 'Elite bounty', ryo: bounty });
        if (flawless) parts.push({ label: 'Flawless victory', ryo: Math.round(bounty * MATCH_RYO.flawlessBountyShare) });
    }

    return { ryo: parts.reduce((sum, part) => sum + part.ryo, 0), parts };
};

const isUnitDown = (unit) => Boolean(unit) && (unit.alive === false || (Number(unit.hp) || 0) <= 0);

// What a finished match says about one player: turns taken, enemies defeated, own losses.
const readMatchPerformance = (match, username) => {
    const players = Array.isArray(match?.players) ? match.players : [];
    const board = match?.board || {};
    const knockouts = players
        .filter((player) => player?.username && player.username !== username)
        .reduce((sum, player) => sum + (Array.isArray(board[player.username]) ? board[player.username] : []).filter(isUnitDown).length, 0);
    const ownUnits = Array.isArray(board[username]) ? board[username] : [];
    return {
        turns: Number(match?.economy?.turnCounts?.[username]) || 0,
        knockouts,
        flawless: ownUnits.length > 0 && !ownUnits.some(isUnitDown),
    };
};

module.exports = { MATCH_RYO, resolveMatchRyo, resolveEliteBounty, readMatchPerformance };
