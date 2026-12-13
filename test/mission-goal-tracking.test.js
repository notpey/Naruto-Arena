const assert = require('node:assert/strict');
const test = require('node:test');
const characters = require('../data/characters');
const battle = require('../battleLogic');
const { getMissionCharacterTags, teamCoversGroupMembers } = require('../data/missionCharacterTags');
const server = require('../server.js');

const {
    getDefaultMissionCatalog, resolveMissionCatalogState, normalizeMissionCatalog,
    getMissionTagGoalIncrement, applyMissionProgressForUsers,
    resolveRosterIndicesForCharacterIds, __setTestUsersCollection,
} = server;

// ---- Battle engine: what it records for missions (record-only) ----------------------------------

const indexOf = (id) => characters.findIndex((character) => character.id === id);
const pool = () => ({ taijutsu: 10, ninjutsu: 10, bloodline: 10, genjutsu: 10 });
const matchFor = (allies, enemies) => {
    const players = [
        { username: 'p1', team: allies.map(indexOf) },
        { username: 'p2', team: enemies.map(indexOf) },
    ];
    const match = {
        players, board: battle.buildInitialBoard(players, characters),
        chakraPools: { p1: pool(), p2: pool() },
        economy: { turnCounts: { p1: 0, p2: 0 } }, pendingTurns: {},
    };
    Object.entries(match.board).forEach(([username, units]) =>
        units.forEach((unit) => { unit.username = username; }));
    return match;
};
const cast = (match, username, actorSlot, skillIndex, targetUsername = null, targetSlot = 0) => {
    match.pendingTurns[username] = {
        queueOrder: [actorSlot],
        queuedByActorSlot: { [actorSlot]: {
            skillIndex,
            targetSelection: targetUsername ? [{ username: targetUsername, slot: targetSlot }] : [],
        } },
    };
    battle.resolvePendingTurnSkills({ match, actingUsername: username, characters });
};
const statsOf = (unit) => unit.state.missionStats;

test('the engine records each skill use with its classes', () => {
    const match = matchFor(['uchiha-sasuke'], ['tenten']);
    cast(match, 'p1', 0, 0, 'p2', 0); // Shadow Shuriken Technique: Physical, Instant
    const uses = statsOf(match.board.p1[0]).uses;
    assert.equal(uses.length, 1);
    assert.deepEqual(uses[0].ids, ['uchiha-sasuke-shadow-shuriken-technique']);
    assert.ok(uses[0].classes.includes('physical'));
    assert.equal(match.board.p2[0].hp, 80, 'the battle itself is unchanged');
});

test('the engine records a kill for the unit that landed it', () => {
    const match = matchFor(['uchiha-sasuke'], ['tenten']);
    match.board.p2[0].hp = 10;
    cast(match, 'p1', 0, 0, 'p2', 0);
    assert.equal(match.board.p2[0].alive, false);
    assert.deepEqual(statsOf(match.board.p1[0]).kills, [match.board.p2[0].rosterIndex]);
});

test('the engine records health regained by a healed ally', () => {
    const match = matchFor(['nohara-rin', 'uzumaki-naruto'], ['tenten']);
    match.board.p1[1].hp = 50;
    cast(match, 'p1', 0, 1, 'p1', 1); // Healing Touch on Naruto
    const healed = match.board.p1[1].hp - 50;
    assert.ok(healed > 0);
    assert.equal(statsOf(match.board.p1[1]).healsReceived, 1);
    assert.equal(statsOf(match.board.p1[1]).healthReceived, healed);
});

test('the engine records anti-heal statuses landed on enemies', () => {
    const match = matchFor(['orochimaru'], ['uzumaki-naruto', 'haruno-sakura', 'tenten']);
    cast(match, 'p1', 0, 0, 'p2', 0); // Kusanagi: the target can't be healed
    assert.ok(match.board.p2[0].state.statuses.some((status) => status.id === 'orochimaru_kusanagi_cantbehealed'));
    assert.equal(statsOf(match.board.p1[0]).antiHeals, 1);
});

// ---- Groups -------------------------------------------------------------------------------------

test('mission groups: villages, Sannin and Teams 8, 9 and 10', () => {
    const tagsOf = (characterId, extra = {}) => getMissionCharacterTags({ characterId, ...extra });
    assert.ok(tagsOf('nidaime-hokage').has('konoha-ninja'), 'editor-made characters are grouped by ID');
    assert.ok(tagsOf('hoshigaki-kisame').has('non-konoha-ninja'));
    assert.ok(!tagsOf('maito-gai').has('non-konoha-ninja'));
    assert.ok(tagsOf('kid-gaara').has('sand-ninja'));
    assert.ok(tagsOf('tayuya').has('sound-ninja'));
    assert.ok(tagsOf('tayuya').has('sound-or-sand-ninja'));
    assert.ok(tagsOf('rock-lee').has('team-9'));
    assert.ok(tagsOf('nara-shikamaru').has('team-10'));
    // Old exam names keep counting the same people.
    assert.ok(tagsOf('nara-shikamaru').has('exam-team-9'));
    assert.ok(tagsOf('rock-lee').has('exam-team-10'));
    // A whole Sannin team needs one of each, not two Jiraiyas.
    assert.equal(teamCoversGroupMembers('sannin', ['jiraiya-2', 'tsunade', 'orochimaru']), true);
    assert.equal(teamCoversGroupMembers('sannin', ['jiraiya', 'jiraiya-2', 'tsunade']), false);
    assert.equal(teamCoversGroupMembers('team-9', ['drunken-lee', 'neji-hyuuga', 'tenten']), true);
    assert.equal(teamCoversGroupMembers('konoha-ninja', ['jiraiya', 'jiraiya-2', 'tsunade']), true);
});

test('a whole-team group goal counts a full Team 9', () => {
    const goal = { type: 'win_matches_all_team_tag', character_tag: 'team-9' };
    const matchWith = (ids) => ({ players: [
        { username: 'winner', team: resolveRosterIndicesForCharacterIds(ids) },
        { username: 'loser', team: resolveRosterIndicesForCharacterIds(['temari', 'kankuro', 'gaara-of-the-desert']) },
    ] });
    assert.equal(getMissionTagGoalIncrement(matchWith(['rock-lee', 'neji-hyuuga', 'tenten']), 'winner', goal), 1);
    assert.equal(getMissionTagGoalIncrement(matchWith(['rock-lee', 'neji-hyuuga', 'temari']), 'winner', goal), 0);
});

// ---- Catalog ------------------------------------------------------------------------------------

test('every new mission is wired with its rank, level, reward, requirements and goals', () => {
    const missions = new Map(getDefaultMissionCatalog().map((mission) => [mission.missionId, mission]));
    const expect = (id, rank, level, reward, required, goalTypes) => {
        const mission = missions.get(id);
        assert.ok(mission, `${id} exists`);
        assert.equal(mission.mission_rank, rank, `${id} rank`);
        assert.equal(mission.level_requirement, level, `${id} level`);
        assert.equal(mission.reward_character, reward, `${id} reward`);
        assert.deepEqual(mission.required_mission_ids, required, `${id} requires`);
        assert.deepEqual(mission.goals.map((goal) => goal.type), goalTypes, `${id} goals`);
        assert.equal(mission.image, '/assets/missions/placeholder.png', `${id} placeholder picture`);
    };
    expect('gaaras-past', 'dc', 6, 'kid-gaara', [], ['win_matches_any', 'win_matches_against_tag']);
    expect('konohas-finest-tracker', 'dc', 6, 'pakkun', ['hidden-hunter'], ['win_matches_against_tag']);
    expect('assassin-in-the-moonlit-night', 'dc', 6, 'yashamaru', ['gaaras-past'],
        ['win_matches', 'win_matches_against_any']);
    expect('newfound-power', 'dc', 11, 'cursed-seal-sasuke', ['chuunin-exam-the-forest-of-death'],
        ['win_matches', 'win_matches_against_tag']);
    expect('the-beast-inside', 'dc', 11, 'shukaku-gaara', ['newfound-power', 'assassin-in-the-moonlit-night'],
        ['kill_enemies', 'win_matches', 'win_matches']);
    expect('medical-training', 'b', 16, 'shizune', [], ['heal_allies']);
    expect('survival', 'b', 16, '', ['the-survivor-of-the-seal'], ['use_anti_heal']);
    expect('the-search-for-jirobo', 'b', 16, 'jirobo', ['newfound-power', 'survival'], ['win_matches_tag', 'win_matches']);
    expect('the-search-for-kidomaru', 'b', 16, 'kidomaru', ['the-search-for-jirobo'], ['win_matches', 'win_streak']);
    expect('the-search-for-sakon', 'b', 16, '', ['the-search-for-kidomaru'], ['win_matches', 'win_streak']);
    expect('the-search-for-tayuya', 'b', 16, 'tayuya', ['the-search-for-sakon'], ['win_matches', 'win_streak']);
    expect('the-search-for-kimimaro', 'b', 16, 'kimimaro', ['the-search-for-tayuya'], ['win_matches', 'win_streak']);
    expect('the-drunken-master', 'b', 16, '', ['the-search-for-kimimaro'], ['win_matches', 'win_streak']);
    expect('the-redemption-of-gaara', 'b', 16, 'rehabilitated-gaara', ['the-search-for-kimimaro'],
        ['win_matches_any', 'win_matches_tag']);
    expect('the-rise-of-a-jinchuuriki', 'b', 21, 'kyuubi-naruto', ['the-drunken-master', 'the-redemption-of-gaara'],
        ['win_matches_any', 'win_matches_against_any']);
    expect('descent-into-darkness', 'b', 21, 'cursed-seal-sasuke-lvl-2-v2', ['the-drunken-master', 'the-redemption-of-gaara'],
        ['win_matches_any', 'win_matches_against_any']);
    expect('team-8-scouting-at-its-best', 'a', 21, 'yuhi-kurenai', [], ['win_matches_all_team_tag']);
    expect('team-9-the-best-taijutsu-team', 'a', 21, 'maito-gai', [], ['win_matches_all_team_tag']);
    expect('team-10-vs-the-sound', 'a', 21, 'sarutobi-asuma', [], ['win_matches_all_team_tag']);
    expect('disciples-of-the-toad', 'a', 21, 'jiraiya-2', [], ['win_matches_any', 'use_skill']);
    expect('disciples-of-the-slug', 'a', 21, 'tsunade', ['medical-training'], ['win_matches_any', 'heal_health']);
    expect('disciples-of-the-snake', 'a', 21, 'orochimaru', ['survival'], ['win_matches_any', 'use_skill']);
    expect('god-of-the-shinobi', 's', 26, 'sandaime-hokage',
        ['disciples-of-the-toad', 'disciples-of-the-slug', 'disciples-of-the-snake'],
        ['win_matches_all_team_tag', 'win_matches_tag', 'win_streak']);
    expect('the-resurrection-of-the-first', 's', 26, 'shodai-hokage', ['god-of-the-shinobi'], ['use_skill_class']);
    expect('the-resurrection-of-the-second', 's', 26, 'nidaime-hokage', ['god-of-the-shinobi'], ['use_skill_class']);
    expect('s-rank-criminal-kisame', 's', 31, 'hoshigaki-kisame', [], ['kill_enemies', 'win_streak', 'win_streak_any']);
    expect('s-rank-criminal-itachi', 's', 31, 'uchiha-itachi', [], ['kill_enemies', 'win_streak', 'win_streak_any']);

    // Drafts: their characters aren't on the live roster yet, so no reward is linked.
    for (const id of ['survival', 'the-search-for-sakon', 'the-drunken-master']) {
        assert.deepEqual(missions.get(id).reward_characters, [], id);
        assert.equal(missions.get(id).reward, 'Reward to be announced.', id);
    }
    // Yashamaru, Shukaku Gaara and Kyuubi Naruto joined the roster (2026-12-08): their missions unlock them.
    [['assassin-in-the-moonlit-night', 'Yashamaru'], ['the-beast-inside', 'Shukaku Gaara'], ['the-rise-of-a-jinchuuriki', 'Kyuubi Naruto']]
        .forEach(([id, name]) => assert.equal(missions.get(id).reward, `Unlock ${name}.`, id));
    assert.equal(missions.get('god-of-the-shinobi').title, 'The God of the Shinobi');
    assert.equal(missions.get('the-god-of-the-shinobi').title, 'Leaf Village Overseer');
    assert.equal(missions.get('the-god-of-the-shinobi').reward_character, 'sarutobi-hiruzen');
    assert.equal(missions.get('team-7-fights-as-a-team').level_requirement, 21);
    assert.deepEqual(missions.get('the-rise-of-a-jinchuuriki').excluded_character_ids,
        ['uchiha-sasuke', 'cursed-seal-lv1-sasuke', 'cursed-seal-sasuke', 'cursed-seal-sasuke-lvl-2-v2']);
    assert.ok(missions.get('descent-into-darkness').excluded_character_ids.includes('kurama'));
    assert.ok(!missions.get('gaaras-past').goals[0].character_ids.includes('kid-gaara'),
        'a mission never asks for the character it unlocks');
    assert.equal(missions.get('s-rank-criminal-itachi').goals[0].summary, 'Kill 20 Konoha ninja.');
    assert.equal(missions.get('disciples-of-the-toad').goals[1].summary, 'Use any Rasengan skill 20 times.');
    assert.equal(missions.get('the-resurrection-of-the-first').goals[0].summary, 'Use 100 Physical skills.');
});

test('catalog version 6 renames, relevels and relabels live missions and adds the new ones once', () => {
    const v5 = getDefaultMissionCatalog().slice(0, 21).map((mission) => {
        if (mission.missionId === 'the-god-of-the-shinobi') return { ...mission, title: 'The God of the Shinobi' };
        if (mission.missionId === 'team-7-fights-as-a-team') return { ...mission, level_requirement: 16 };
        if (mission.missionId === 'chuunin-exam-the-forest-of-death') {
            return { ...mission, image: 'https://i.imgur.com/w7uR69W.png', goals: [
                { type: 'win_matches_all_team_tag', character_tag: 'exam-team-7', character_name: 'Team 7', wins: 3 },
                { type: 'win_matches_all_team_tag', character_tag: 'exam-team-8', character_name: 'Team 8', wins: 3 },
                { type: 'win_matches_all_team_tag', character_tag: 'exam-team-9', character_name: 'Team 9 (Shikamaru, Chouji, Ino)', wins: 3 },
                { type: 'win_matches_all_team_tag', character_tag: 'exam-team-10', character_name: 'Team 10 (Lee, Neji, Tenten)', wins: 3 },
            ] };
        }
        return mission;
    });
    const resolved = resolveMissionCatalogState({ catalogVersion: 5, missions: v5 });
    assert.equal(resolved.migrate, true);
    const byId = new Map(resolved.missions.map((mission) => [mission.missionId, mission]));
    assert.equal(byId.get('the-god-of-the-shinobi').title, 'Leaf Village Overseer');
    assert.equal(byId.get('team-7-fights-as-a-team').level_requirement, 21);
    const forest = byId.get('chuunin-exam-the-forest-of-death');
    assert.equal(forest.image, 'https://i.imgur.com/w7uR69W.png', 'admin edits are kept');
    assert.deepEqual(forest.goals.map((goal) => [goal.character_tag, goal.character_name]), [
        ['exam-team-7', 'Team 7'], ['team-8', 'Team 8 (Kiba, Shino, Hinata)'],
        ['team-10', 'Team 10 (Shikamaru, Chouji, Ino)'], ['team-9', 'Team 9 (Lee, Neji, Tenten)'],
    ]);
    assert.equal(resolved.missions.length, 48);
    assert.equal(byId.get('gaaras-past').sortOrder, 22);

    const again = resolveMissionCatalogState({ catalogVersion: 6, missions: resolved.missions });
    assert.equal(again.migrate, false);
    // A mission an admin deletes after version 6 isn't brought back.
    const trimmed = resolved.missions.filter((mission) => mission.missionId !== 'survival');
    assert.equal(resolveMissionCatalogState({ catalogVersion: 6, missions: trimmed }).missions
        .some((mission) => mission.missionId === 'survival'), false);
});

test('mission fields the editor saves survive normalization', () => {
    const [mission] = normalizeMissionCatalog([{
        missionId: 'x', title: 'X', reward_character: 'tsunade',
        required_mission_ids: ['Medical Training', 'x'],
        excluded_character_ids: ['uchiha-sasuke'], excluded_label: 'Sasuke',
        goals: [
            { type: 'use_skill', skill_ids: ['a', 'b'], skill_name: 'A or B', wins: 3 },
            { type: 'kill_enemies', character_tag: 'konoha-ninja', target_name: 'Konoha ninja', wins: 2 },
            { type: 'use_skill_class', skill_class: 'Chakra', wins: 4 },
            { type: 'heal_health', wins: 50 },
        ],
    }]);
    assert.deepEqual(mission.required_mission_ids, ['medical-training'], 'a mission never requires itself');
    assert.deepEqual(mission.excluded_character_ids, ['uchiha-sasuke']);
    assert.equal(mission.excluded_label, 'Sasuke');
    assert.deepEqual(mission.goals[0].skill_ids, ['a', 'b']);
    assert.equal(mission.goals[1].character_tag, 'konoha-ninja');
    assert.equal(mission.goals[2].skill_class, 'chakra');
    assert.equal(mission.goals[3].summary, 'Heal 50 health.');
});

// ---- End of battle: progress ----------------------------------------------------------------------

const runMission = async ({ missionId, team, opponentTeam, didWin = true, missionStats = [], profile = {} }) => {
    const user = {
        _id: 'u1', username: 'hero', createdAt: new Date('2026-01-01'),
        profile: { ladder: { level: 40, experiencePoints: 400000 }, ...profile },
    };
    const updates = [];
    __setTestUsersCollection({
        find: () => ({ toArray: async () => [user] }),
        updateOne: async (_filter, update) => { updates.push(update); },
    });
    const heroTeam = resolveRosterIndicesForCharacterIds(team);
    const foeTeam = resolveRosterIndicesForCharacterIds(opponentTeam);
    assert.ok([...heroTeam, ...foeTeam].every((index) => index >= 0), 'test characters are on the roster');
    const match = {
        mode: 'ladder',
        players: [
            { username: 'hero', team: heroTeam },
            { username: 'foe', team: foeTeam },
        ],
        board: {
            hero: heroTeam.map((rosterIndex, slot) => ({ rosterIndex,
                state: { statuses: [], ...(missionStats[slot] ? { missionStats: missionStats[slot] } : {}) } })),
            foe: foeTeam.map((rosterIndex) => ({ rosterIndex, state: { statuses: [] } })),
        },
    };
    try {
        await applyMissionProgressForUsers(match, didWin ? 'hero' : 'foe', new Date());
    } finally {
        __setTestUsersCollection(undefined);
    }
    const saved = updates.at(-1)?.$set?.profile;
    const progress = saved?.missions?.progressByMissionId?.[missionId];
    return { progress, counts: Object.values(progress?.goalProgressByIndex || {}).map((goal) => goal.count) };
};
const done = (...ids) => ({ missions: { progressByMissionId: Object.fromEntries(
    ids.map((id) => [id, { completedAt: '2026-11-01T00:00:00.000Z' }])) } });
const foeTeam = ['tenten', 'temari', 'kankuro'];

test('a mission counts nothing until the missions it requires are finished', async () => {
    const team = ['uchiha-sasuke', 'haruno-sakura', 'uzumaki-naruto'];
    const locked = await runMission({ missionId: 'newfound-power', team, opponentTeam: foeTeam });
    assert.equal(locked.progress, undefined);
    const open = await runMission({ missionId: 'newfound-power', team, opponentTeam: foeTeam,
        profile: done('chuunin-exam-the-forest-of-death') });
    assert.deepEqual(open.counts, [1, 0], 'Sasuke won; no Sound ninja on the other team');
});

test('heal, anti-heal, kill and skill-class goals add up what the battle recorded', async () => {
    const team = ['haruno-sakura', 'uzumaki-naruto', 'nohara-rin'];
    const heals = await runMission({ missionId: 'medical-training', team, opponentTeam: foeTeam, didWin: false,
        missionStats: [{ healsReceived: 2, healthReceived: 40 }, { healsReceived: 1, healthReceived: 15 }] });
    assert.deepEqual(heals.counts, [3], 'heals count win or lose');

    const health = await runMission({ missionId: 'disciples-of-the-slug', team, opponentTeam: foeTeam,
        profile: done('medical-training'),
        missionStats: [{ healsReceived: 2, healthReceived: 40 }, { healsReceived: 1, healthReceived: 15 }] });
    assert.deepEqual(health.counts, [1, 55]);

    const antiHeal = await runMission({ missionId: 'survival', team, opponentTeam: foeTeam,
        profile: done('the-survivor-of-the-seal'), missionStats: [{ antiHeals: 4 }] });
    assert.deepEqual(antiHeal.counts, [4]);

    const physical = await runMission({ missionId: 'the-resurrection-of-the-first', team, opponentTeam: foeTeam,
        profile: done('god-of-the-shinobi'), missionStats: [{ uses: [
            { ids: ['a'], classes: ['physical', 'instant'] }, { ids: ['b'], classes: ['chakra'] },
            { ids: ['c'], classes: ['physical'] },
        ] }] });
    assert.deepEqual(physical.counts, [2]);

    const [tenten, temari] = resolveRosterIndicesForCharacterIds(['tenten', 'temari']);
    const kills = await runMission({ missionId: 's-rank-criminal-itachi', team, opponentTeam: foeTeam,
        missionStats: [{ kills: [tenten, temari] }] });
    assert.deepEqual(kills.counts, [1, 0, 0], 'Tenten is Konoha, Temari is not');
});

test('kill goals can require the killer: any Gaara', async () => {
    const team = ['gaara-of-the-desert', 'uzumaki-naruto', 'haruno-sakura'];
    const [tenten, temari, kankuro] = resolveRosterIndicesForCharacterIds(['tenten', 'temari', 'kankuro']);
    const result = await runMission({ missionId: 'the-beast-inside', team, opponentTeam: foeTeam,
        profile: done('newfound-power', 'assassin-in-the-moonlit-night'),
        missionStats: [{ kills: [tenten, temari] }, { kills: [kankuro] }] });
    assert.equal(result.counts[0], 2, "only Gaara's kills count");
});

test('Rasengan uses count from any listed skill', async () => {
    const team = ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke'];
    const result = await runMission({ missionId: 'disciples-of-the-toad', team, opponentTeam: foeTeam,
        missionStats: [{ uses: [{ ids: ['uzumaki-naruto-rasengan'], classes: [] },
            { ids: ['uzumaki-naruto-rasengan'], classes: [] }, { ids: ['other'], classes: [] }] }] });
    assert.deepEqual(result.counts, [1, 2]);
});

test('"win against" goals and excluded characters', async () => {
    const opened = done('the-drunken-master', 'the-redemption-of-gaara');
    const vsSasuke = await runMission({ missionId: 'the-rise-of-a-jinchuuriki',
        team: ['uzumaki-naruto', 'haruno-sakura', 'tenten'], opponentTeam: ['uchiha-sasuke', 'temari', 'kankuro'],
        profile: opened });
    assert.deepEqual(vsSasuke.counts, [1, 1]);
    const withSasuke = await runMission({ missionId: 'the-rise-of-a-jinchuuriki',
        team: ['uzumaki-naruto', 'uchiha-sasuke', 'tenten'], opponentTeam: ['uchiha-sasuke', 'temari', 'kankuro'],
        profile: opened });
    assert.equal(withSasuke.progress, undefined, 'a Sasuke on your team counts nothing');
    const noSasukeFoe = await runMission({ missionId: 'the-rise-of-a-jinchuuriki',
        team: ['uzumaki-naruto', 'haruno-sakura', 'tenten'], opponentTeam: foeTeam, profile: opened });
    assert.deepEqual(noSasukeFoe.counts, [1, 0]);
});

test('a finished streak goal stays finished after a later loss', async () => {
    const missionId = 'the-sounds-amongst-the-leaves'; // goals: win 4 with Sasuke, win 2 in a row with Sasuke
    const mission = getDefaultMissionCatalog().find((entry) => entry.missionId === missionId);
    const team = ['uchiha-sasuke', 'haruno-sakura', 'uzumaki-naruto'];
    const streakDone = { missions: { progressByMissionId: { [missionId]: {
        revision: mission.revision,
        goalProgressByIndex: { 0: { count: 1 }, 1: { count: 2, completedAt: '2026-11-01T00:00:00.000Z' } },
    } } } };
    const lost = await runMission({ missionId, team, opponentTeam: foeTeam, didWin: false, profile: streakDone });
    assert.deepEqual(lost.counts, [1, 2], 'the loss does not undo the streak');
    assert.ok(lost.progress.goalProgressByIndex[1].completedAt);

    // A goal reset to 0 by the old rule is restored to full.
    streakDone.missions.progressByMissionId[missionId].goalProgressByIndex[1].count = 0;
    const repaired = await runMission({ missionId, team, opponentTeam: foeTeam, didWin: false, profile: streakDone });
    assert.deepEqual(repaired.counts, [1, 2]);

    // An unfinished streak still resets on a loss.
    streakDone.missions.progressByMissionId[missionId].goalProgressByIndex[1] = { count: 1 };
    const broken = await runMission({ missionId, team, opponentTeam: foeTeam, didWin: false, profile: streakDone });
    assert.deepEqual(broken.counts, [1, 0]);
});
