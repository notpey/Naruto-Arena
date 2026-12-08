const characters = require('./characters');

const byId = new Map(characters.map((character) => [character.characterId, character]));
const winWith = (characterId, wins) => ({ type: 'win_matches', character_id: characterId, wins });
const winStreak = (characterId, wins) => ({ type: 'win_streak', character_id: characterId, wins });
const winWithAny = (characterIds, wins, label) => ({
    type: 'win_matches_any', character_ids: characterIds, character_name: label, wins,
});
const winWithTag = (characterTag, wins, label, type = 'win_matches_tag') => ({
    type, character_tag: characterTag, character_name: label, wins,
});

const launchMissions = [
    ['a-new-generation', 'A New Generation', 1, 'sarutobi-konohamaru',
        [winWith('uzumaki-naruto', 3)]],
    ['duty-of-a-sensei', 'Duty of a Sensei', 1, 'umino-iruka',
        [winWithTag('konoha-genin', 5, 'a Konoha genin'), winWith('uzumaki-naruto', 3)]],
    ['a-dishonored-shinobi', 'A Dishonored Shinobi', 1, 'mizuki',
        [winWithTag('konoha-genin', 5, 'Konoha genin', 'win_matches_against_tag')]],
    ['private-lesson', 'Private Lesson', 1, 'ebisu',
        [winWith('sarutobi-konohamaru', 3)]],
    ['mist-ascendant', 'Mist Ascendant', 6, 'demon-brothers',
        [winWithAny(['umino-iruka', 'mizuki', 'sarutobi-konohamaru', 'ebisu'], 4,
            'an Academy mission character')]],
    ['hidden-hunter', 'Hidden Hunter', 6, 'haku',
        [winWith('demon-brothers', 4),
            winWithAny(['uzumaki-naruto', 'uchiha-sasuke'], 4, 'Naruto or Sasuke')]],
    ['devotion', 'Devotion', 11, 'momochi-zabuza',
        [winWith('haku', 4)]],
    ['gatos-enforcers', "Gatō's Enforcers", 6, 'zori-and-waraji',
        [winWithAny(['uzumaki-naruto', 'uchiha-sasuke', 'haruno-sakura'], 5, 'a Team 7 member')]],
    ['the-shipping-magnate', 'The Shipping Magnate', 6, 'gato',
        [winWith('zori-and-waraji', 4)]],
    ['team-7-fights-as-a-team', 'Team 7 Fights as a Team', 21, 'hatake-kakashi',
        [winWithTag('team-7', 5, 'Team 7', 'win_matches_all_team_tag')]],
    ['the-god-of-the-shinobi', 'Leaf Village Overseer', 11, 'sarutobi-hiruzen',
        [winWithTag('konoha-ninja', 30, 'Konoha ninja', 'win_matches_tag_members')]],
    ['double-lucky', 'Double Lucky', 6, 'oboro',
        [winStreak('uzumaki-naruto', 2), winStreak('uchiha-sasuke', 2),
            winStreak('haruno-sakura', 2)], 'dc'],
    ['a-rare-opportunity', 'A Rare Opportunity', 6, 'shigure',
        [winWith('oboro', 4), winWith('gaara-of-the-desert', 4)], 'dc'],
    ['chuunin-exam-the-forest-of-death', 'Chuunin Exam: The Forest of Death!', 11,
        ['dosu-kinuta', 'zaku-abumi', 'tsuchi-kin'],
        [winWithTag('exam-team-7', 3, 'Team 7 (Naruto, Sasuke, Sakura)', 'win_matches_all_team_tag'),
            winWithTag('team-8', 3, 'Team 8 (Kiba, Shino, Hinata)', 'win_matches_all_team_tag'),
            winWithTag('team-10', 3, 'Team 10 (Shikamaru, Chouji, Ino)', 'win_matches_all_team_tag'),
            winWithTag('team-9', 3, 'Team 9 (Lee, Neji, Tenten)', 'win_matches_all_team_tag')], 'dc'],
    ['the-sounds-amongst-the-leaves', 'The Sounds Amongst the Leaves', 11, 'akadou-yoroi',
        [winWith('uchiha-sasuke', 4), winStreak('uchiha-sasuke', 2)], 'dc'],
    ['twisting-sound', 'Twisting Sound', 11, 'tsurugi-misumi',
        [winWith('akadou-yoroi', 4)], 'dc'],
    ['sand-siblings-at-war', 'Sand Siblings at War', 11, 'baki',
        [winWithTag('konoha-ninja', 10, 'Konoha ninja', 'win_matches_against_tag')], 'b'],
    ['the-moonlight-of-the-leaf', 'The Moonlight of the Leaf', 11, 'gekko-hayate',
        [winWithTag('sound-or-sand-ninja', 10, 'a Sound or Sand ninja', 'win_matches_against_tag')], 'b'],
    ['the-survivor-of-the-seal', 'The Survivor of the Seal', 11, 'mitarashi-anko',
        [winWith('baki', 5), winWith('gekko-hayate', 5)], 'b'],
    ['hostile-takeover', 'Hostile Takeover', 16, 'shiore-orochimaru',
        [winWith('uchiha-sasuke', 5), winWith('mitarashi-anko', 5)], 'b'],
    ['the-yellow-flash', 'The Yellow Flash', 26, 'namikaze-minato',
        [winWith('nohara-rin', 5), winWith('uchiha-obito', 5), winWith('young-kakashi', 5),
            winWithTag('konoha-ninja-outside-team-minato', 20, 'any other Konoha ninja')]],
].map(([missionId, title, level, reward, goals, rank], index) => {
    const rewardIds = Array.isArray(reward) ? reward : [reward];
    const characterId = rewardIds[0];
    const character = byId.get(characterId);
    const newMission = index >= 11;
    const rewardNames = rewardIds.map((id) => byId.get(id)?.name || id);
    return {
        missionId, title, level_requirement: level,
        ...(rank ? { mission_rank: rank }
            : missionId === 'devotion' || missionId === 'the-god-of-the-shinobi'
            ? { mission_rank: 'b' }
            : missionId === 'team-7-fights-as-a-team' ? { mission_rank: 'a' } : {}),
        mode_restriction: { allowed_modes: ['quick', 'ladder'] },
        reward_character: characterId,
        ...(rewardIds.length > 1 ? { reward_characters: rewardIds } : {}),
        reward_character_name: character?.name || characterId,
        reward: `Unlock ${rewardNames.join(', ')}.`,
        image: newMission ? '' : character?.facePicture || '',
        imageAlt: `${character?.name || characterId} portrait`,
        characterName: rewardNames.join(', '),
        portrait: character?.facePicture || '',
        portraitAlt: `${character?.name || characterId} portrait`,
        requirements: [], goals, sortOrder: index + 1,
        revision: newMission ? 1 : ['duty-of-a-sensei', 'a-dishonored-shinobi', 'hidden-hunter',
            'the-shipping-magnate', 'team-7-fights-as-a-team',
            'the-god-of-the-shinobi'].includes(missionId) ? 3 : 2,
    };
});

// ---------------------------------------------------------------------------------------------
// Missions added December 2026 (mission catalog version 6). Pictures use the shared placeholder
// until mission art is uploaded in the ACP Mission Editor.
const MISSION_PLACEHOLDER_IMAGE = '/assets/missions/placeholder.png';
const ANY_GAARA = ['gaara-of-the-desert', 'kid-gaara', 'shukaku-gaara', 'rehabilitated-gaara', 'kazekage-gaara'];
const ANY_NARUTO = ['uzumaki-naruto', 'kyuubi-naruto', 'four-tails-kyuubi-naruto', 'uzumaki-naruto-s'];
const ANY_SASUKE = ['uchiha-sasuke', 'cursed-seal-lv1-sasuke', 'cursed-seal-sasuke', 'cursed-seal-sasuke-lvl-2-v2'];
const SOUND_FIVE = ['jirobo', 'kidomaru', 'sakon-and-ukon', 'tayuya', 'kimimaro'];
const RASENGAN_SKILLS = ['uzumaki-naruto-rasengan', 'kyuubi-naruto-kyuubi-rasengan', 'uzumaki-naruto-s-oodama-rasengan'];
const SHARINGAN_SKILLS = [
    'hatake-kakashi-sharingan-counter', 'young-kakashi-implanted-sharingan',
    'cursed-seal-lv1-sasuke-cursed-sharingan', 'cursed-seal-sasuke-void-sharingan',
    'cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan',
    'cursed-seal-sasuke-lvl-2-v2-corrupted-chidori-transformed',
    'cursed-seal-sasuke-lvl-2-v2-corrupted-sharingan-second-use-transformed',
    'uchiha-itachi-mangekyo-sharingan', 'uchiha-itachi-sharingan-insight',
];
// Planned rewards not on the live roster yet; their missions are drafted with no reward linked.
// Yashamaru, Shukaku Gaara and Kyuubi Naruto are on the roster now (2026-12-08), so their missions unlock them.
const DRAFT_REWARD_IDS = ['yakushi-kabuto', 'sakon-and-ukon', 'drunken-lee'];
// Reward characters with no code file (made in the ACP Character Editor, or not built yet).
const NEW_REWARD_NAMES = { yashamaru: 'Yashamaru', 'nidaime-hokage': 'Nidaime Hokage' };
const winAny = (ids, wins, label) => ({ type: 'win_matches_any', character_ids: ids, character_name: label, wins });
const winStreakAny = (ids, wins, label) => ({ type: 'win_streak_any', character_ids: ids, character_name: label, wins });
const winAgainstAny = (ids, wins, label) => ({ type: 'win_matches_against_any', character_ids: ids, character_name: label, wins });
const killEnemies = (wins, { by = [], byLabel = '', tag = '', tagLabel = '' } = {}) => ({
    type: 'kill_enemies', wins,
    ...(by.length ? { character_ids: by, character_name: byLabel } : {}),
    ...(tag ? { character_tag: tag, target_name: tagLabel } : {}),
});
const useSkills = (skillIds, wins, label) => ({ type: 'use_skill', skill_id: skillIds[0], skill_ids: skillIds, skill_name: label, wins });
const count = (type, wins, extra = {}) => ({ type, wins, ...extra });

const newMissions = [
    // D & C rank
    ['gaaras-past', "Gaara's Past", 6, 'dc', 'kid-gaara', [],
        [winAny(ANY_GAARA, 4, 'any Gaara'), winWithTag('sand-ninja', 2, 'a Sand ninja', 'win_matches_against_tag')]],
    ['konohas-finest-tracker', "Konoha's Finest Tracker", 6, 'dc', 'pakkun', ['hidden-hunter'],
        [winWithTag('non-konoha-ninja', 6, 'a non-Konoha ninja', 'win_matches_against_tag')]],
    ['assassin-in-the-moonlit-night', 'Assassin in the Moonlit Night', 6, 'dc', 'yashamaru', ['gaaras-past'],
        [winWith('kid-gaara', 5), winAgainstAny(ANY_GAARA, 2, 'any Gaara')]],
    ['newfound-power', 'Newfound Power', 11, 'dc', 'cursed-seal-sasuke', ['chuunin-exam-the-forest-of-death'],
        [winWith('uchiha-sasuke', 5), winWithTag('sound-ninja', 3, 'a Sound ninja', 'win_matches_against_tag')]],
    ['the-beast-inside', 'The Beast Inside', 11, 'dc', 'shukaku-gaara', ['newfound-power', 'assassin-in-the-moonlit-night'],
        [killEnemies(5, { by: ANY_GAARA, byLabel: 'any Gaara' }), winWith('cursed-seal-sasuke', 5), winWith('yashamaru', 5)]],
    // B rank
    ['medical-training', 'Medical Training', 16, 'b', 'shizune', [], [count('heal_allies', 30)]],
    ['survival', 'Survival', 16, 'b', 'yakushi-kabuto', ['the-survivor-of-the-seal'], [count('use_anti_heal', 30)]],
    ['the-search-for-jirobo', 'The Search for Jirōbō', 16, 'b', 'jirobo', ['newfound-power', 'survival'],
        [winWithTag('sound-ninja', 5, 'a Sound ninja'), winWith('cursed-seal-sasuke', 5)]],
    ['the-search-for-kidomaru', 'The Search for Kidōmaru', 16, 'b', 'kidomaru', ['the-search-for-jirobo'],
        [winWith('jirobo', 10), winStreak('jirobo', 3)]],
    ['the-search-for-sakon', 'The Search for Sakon', 16, 'b', 'sakon-and-ukon', ['the-search-for-kidomaru'],
        [winWith('kidomaru', 10), winStreak('kidomaru', 3)]],
    ['the-search-for-tayuya', 'The Search for Tayuya', 16, 'b', 'tayuya', ['the-search-for-sakon'],
        [winWith('sakon-and-ukon', 10), winStreak('sakon-and-ukon', 3)]],
    ['the-search-for-kimimaro', 'The Search for Kimimaro', 16, 'b', 'kimimaro', ['the-search-for-tayuya'],
        [winWith('tayuya', 10), winStreak('tayuya', 3)]],
    ['the-drunken-master', 'The Drunken Master', 16, 'b', 'drunken-lee', ['the-search-for-kimimaro'],
        [winWith('rock-lee', 5), winStreak('rock-lee', 3)]],
    ['the-redemption-of-gaara', 'The Redemption of Gaara', 16, 'b', 'rehabilitated-gaara', ['the-search-for-kimimaro'],
        [winAny(SOUND_FIVE, 10, 'a Sound Five member'), winWithTag('sand-ninja', 10, 'a Sand ninja')]],
    ['the-rise-of-a-jinchuuriki', 'The Rise of a Jinchuuriki', 21, 'b', 'kyuubi-naruto',
        ['the-drunken-master', 'the-redemption-of-gaara'],
        [winAny([...ANY_NARUTO, 'kurama'], 10, 'any Naruto or Kurama'), winAgainstAny(ANY_SASUKE, 10, 'any Sasuke')],
        { excluded_character_ids: ANY_SASUKE, excluded_label: 'any Sasuke' }],
    ['descent-into-darkness', 'Descent Into Darkness', 21, 'b', 'cursed-seal-sasuke-lvl-2-v2',
        ['the-drunken-master', 'the-redemption-of-gaara'],
        [winAny(ANY_SASUKE, 10, 'any Sasuke'), winAgainstAny([...ANY_NARUTO, 'kurama'], 10, 'any Naruto')],
        { excluded_character_ids: [...ANY_NARUTO, 'kurama'], excluded_label: 'any Naruto' }],
    // A rank
    ['team-8-scouting-at-its-best', 'Team 8: Scouting at Its Best', 21, 'a', 'yuhi-kurenai', [],
        [winWithTag('team-8', 5, 'Team 8 (Kiba, Shino, Hinata)', 'win_matches_all_team_tag')]],
    ['team-9-the-best-taijutsu-team', 'Team 9: The Best Taijutsu Team', 21, 'a', 'maito-gai', [],
        [winWithTag('team-9', 5, 'Team 9 (Lee, Neji, Tenten)', 'win_matches_all_team_tag')]],
    ['team-10-vs-the-sound', 'Team 10 vs. the Sound', 21, 'a', 'sarutobi-asuma', [],
        [winWithTag('team-10', 5, 'Team 10 (Shikamaru, Chouji, Ino)', 'win_matches_all_team_tag')]],
    ['disciples-of-the-toad', 'Disciples of the Toad', 21, 'a', 'jiraiya-2', [],
        [winAny(ANY_NARUTO, 10, 'any Naruto'), useSkills(RASENGAN_SKILLS, 20, 'any Rasengan skill')]],
    ['disciples-of-the-slug', 'Disciples of the Slug', 21, 'a', 'tsunade', ['medical-training'],
        [winAny(['haruno-sakura', 'shizune'], 10, 'Sakura or Shizune'), count('heal_health', 200)]],
    ['disciples-of-the-snake', 'Disciples of the Snake', 21, 'a', 'orochimaru', ['survival'],
        [winAny([...ANY_SASUKE, 'yakushi-kabuto'], 10, 'any Sasuke or Kabuto'),
            useSkills(SHARINGAN_SKILLS, 20, 'a Sharingan skill')]],
    // S rank
    ['god-of-the-shinobi', 'The God of the Shinobi', 26, 's', 'sandaime-hokage',
        ['disciples-of-the-toad', 'disciples-of-the-slug', 'disciples-of-the-snake'],
        [winWithTag('sannin', 5, 'the Sannin (Jiraiya, Tsunade, Orochimaru)', 'win_matches_all_team_tag'),
            winWithTag('konoha-ninja', 30, 'a Konoha ninja'), winStreak('sarutobi-konohamaru', 3)]],
    ['the-resurrection-of-the-first', 'The Resurrection of the First', 26, 's', 'shodai-hokage', ['god-of-the-shinobi'],
        [count('use_skill_class', 100, { skill_class: 'physical' })]],
    ['the-resurrection-of-the-second', 'The Resurrection of the Second', 26, 's', 'nidaime-hokage', ['god-of-the-shinobi'],
        [count('use_skill_class', 100, { skill_class: 'chakra' })]],
    ['s-rank-criminal-kisame', 'S-Rank Criminal Kisame!', 31, 's', 'hoshigaki-kisame', [],
        [killEnemies(20, { tag: 'non-konoha-ninja', tagLabel: 'non-Konoha ninja' }), winStreak('momochi-zabuza', 5),
            winStreakAny(['sarutobi-asuma', 'maito-gai'], 5, 'Asuma or Gai')]],
    ['s-rank-criminal-itachi', 'S-Rank Criminal Itachi!', 31, 's', 'uchiha-itachi', [],
        [killEnemies(20, { tag: 'konoha-ninja', tagLabel: 'Konoha ninja' }), winStreak('uchiha-sasuke', 5),
            winStreakAny(['yuhi-kurenai', 'hatake-kakashi'], 5, 'Kurenai or Kakashi')]],
].map(([missionId, title, level, rank, characterId, requiredMissionIds, goals, extra = {}], index) => {
    const character = byId.get(characterId);
    const name = character?.name || NEW_REWARD_NAMES[characterId] || characterId;
    // Drafts: the character isn't on the live roster yet, so no reward is linked. An admin picks
    // the character in the Mission Editor once it exists.
    const draft = DRAFT_REWARD_IDS.includes(characterId);
    return {
        missionId, title, level_requirement: level, mission_rank: rank,
        mode_restriction: { allowed_modes: ['quick', 'ladder'] },
        reward_character: draft ? '' : characterId,
        reward_character_name: draft ? '' : name,
        reward: draft ? 'Reward to be announced.' : `Unlock ${name}.`,
        image: MISSION_PLACEHOLDER_IMAGE,
        imageAlt: `${title} mission artwork`,
        characterName: draft ? '' : name,
        portrait: draft ? '' : character?.facePicture || '',
        portraitAlt: draft ? '' : `${name} portrait`,
        requirements: [],
        required_mission_ids: requiredMissionIds,
        ...extra,
        // A mission never asks for the character it unlocks ("any Gaara" in Gaara's Past skips Kid Gaara).
        goals: goals.map((goal) => (Array.isArray(goal.character_ids)
            ? { ...goal, character_ids: goal.character_ids.filter((id) => id !== characterId) }
            : NEW_REWARD_NAMES[goal.character_id] ? { ...goal, character_name: NEW_REWARD_NAMES[goal.character_id] } : goal)),
        sortOrder: launchMissions.length + index + 1,
        revision: 1,
    };
});

module.exports = [...launchMissions, ...newMissions];
module.exports.NEW_MISSION_IDS_V6 = newMissions.map((mission) => mission.missionId);
module.exports.MISSION_PLACEHOLDER_IMAGE = MISSION_PLACEHOLDER_IMAGE;
module.exports.DRAFT_MISSION_IDS = newMissions.filter((mission) => !mission.reward_character).map((mission) => mission.missionId);
