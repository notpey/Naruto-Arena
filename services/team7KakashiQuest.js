// One-time migration: Kakashi counts as a member of Team 7 for Naruto, Sakura and Sasuke's
// awakening quests. Field-level: only adds him to each quest's ally list; everything else is kept.
const TEAM_7_KAKASHI_MIGRATION_ID = 'team-7-quest-counts-kakashi-2026-11-28';
const TEAM_7_KAKASHI_CHARACTER_IDS = ['uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke'];
const KAKASHI = 'hatake-kakashi';

const applyTeam7KakashiQuest = (entry) => {
    if (!TEAM_7_KAKASHI_CHARACTER_IDS.includes(entry?.characterId)) return entry;
    const ids = entry?.passive?.awakening?.allyCharacterIdsProgress;
    if (!Array.isArray(ids) || ids.includes(KAKASHI)) return entry;
    return { ...entry, passive: { ...entry.passive,
        awakening: { ...entry.passive.awakening, allyCharacterIdsProgress: [...ids, KAKASHI] } } };
};

module.exports = { TEAM_7_KAKASHI_MIGRATION_ID, TEAM_7_KAKASHI_CHARACTER_IDS, applyTeam7KakashiQuest };
