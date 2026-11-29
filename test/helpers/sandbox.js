// A small match sandbox for engine tests that use made-up characters (so they never depend on the
// live roster). sandbox([characters...], { p1: [ids], p2: [ids] }) builds a match and returns
// helpers to cast skills, end turns and read state.
const assert = require('node:assert/strict');
const battle = require('../../battleLogic');

const pool = (n = 9) => ({ taijutsu: n, ninjutsu: n, bloodline: n, genjutsu: n });

// A character with sensible defaults: name, 100 health, and skills given as { id, effects, ... }.
const character = (characterId, skills = [], extra = {}) => ({
    id: characterId, characterId, name: extra.name || characterId,
    facePicture: '', characterdeescription: '',
    skills: skills.map((skill) => ({
        name: skill.id, skillimage: '', skilldescription: '', energy: [], cooldown: 0,
        classes: ['Instant'], target: 'single-enemy', ...skill,
    })),
    ...extra,
});

const sandbox = (roster, teams, { chakra = 9 } = {}) => {
    const indexOf = (id) => {
        const index = roster.findIndex((entry) => entry.characterId === id);
        assert.ok(index >= 0, `no character ${id}`);
        return index;
    };
    const players = [{ username: 'p1', team: teams.p1.map(indexOf) }, { username: 'p2', team: (teams.p2 || []).map(indexOf) }];
    const match = { matchId: 'm', mode: 'quick', players, board: battle.buildInitialBoard(players, roster),
        chakraPools: { p1: pool(chakra), p2: pool(chakra) }, economy: { turnCounts: { p1: 0, p2: 0 } }, pendingTurns: {} };
    Object.entries(match.board).forEach(([username, units]) => units.forEach((unit) => { unit.username = username; }));
    const unit = (username, slot = 0) => match.board[username][slot];
    const api = {
        match,
        unit,
        hp: (username, slot = 0) => unit(username, slot).hp,
        status: (username, slot, statusId) => (unit(username, slot).state.statuses || [])
            .find((entry) => entry.id === statusId && (Number(entry.remainingTurns) || 0) > 0) || null,
        passive: (username, slot = 0) => (unit(username, slot).state.statuses || []).find((entry) => entry.metadata?.passive) || null,
        chakra: (username) => Object.values(match.chakraPools[username] || {}).reduce((sum, value) => sum + value, 0),
        // Casts one skill: target is [username, slot] or a list of them.
        cast(username, slot, skillId, target = null) {
            const character = roster[unit(username, slot).rosterIndex];
            const skillIndex = character.skills.findIndex((skill) => skill.id === skillId);
            assert.ok(skillIndex >= 0, skillId);
            const targets = !target ? [] : Array.isArray(target[0]) ? target : [target];
            match.pendingTurns[username] = { queueOrder: [slot], queuedByActorSlot: { [slot]: {
                skillIndex, targetSelection: targets.map(([u, s]) => ({ username: u, slot: s })) } } };
            battle.resolvePendingTurnSkills({ match, actingUsername: username, characters: roster });
            return api;
        },
        endTurn(username) {
            battle.tickStatusesForTurnEnd({ match, endingUsername: username });
            battle.tickCooldownsForTurnEnd({ match, endingUsername: username });
            match.economy.turnCounts[username] += 1;
            return api;
        },
        // One full round: p1 ends their turn, then p2 ends theirs.
        round() { return api.endTurn('p1').endTurn('p2'); },
    };
    return api;
};

module.exports = { sandbox, character, pool };
