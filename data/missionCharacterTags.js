// Mission classifications are separate from combat character tags.
//
// Groups are lists of character IDs. A character that isn't in the code roster yet (made in the
// ACP Character Editor, or not built yet) can still be listed here by its ID.

const konohaNinjaIds = new Set([
    // Genin and their later forms
    'uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke', 'inuzuka-kiba', 'aburame-shino',
    'hyuuga-hinata', 'nara-shikamaru', 'akimichi-chouji', 'yamanaka-ino', 'rock-lee', 'tenten',
    'neji-hyuuga', 'kyuubi-naruto', 'four-tails-kyuubi-naruto', 'cursed-seal-lv1-sasuke',
    'cursed-seal-sasuke', 'cursed-seal-sasuke-lvl-2-v2', 'butterfly-chouji', 'drunken-lee',
    'uzumaki-naruto-s', 'haruno-sakura-s', 'inuzuka-kiba-s', 'aburame-shino-s', 'hyuuga-hinata-s',
    'nara-shikamaru-s', 'akimichi-chouji-s', 'yamanaka-ino-s', 'rock-lee-s', 'tenten-s',
    'hyuuga-neji-s', 'sai', 'hyuuga-hanabi', 'sarutobi-konohamaru',
    // Jounin, sensei and others of the Leaf
    'umino-iruka', 'mizuki', 'ebisu', 'hatake-kakashi', 'hatake-kakashi-s', 'yamato',
    'yuhi-kurenai', 'sarutobi-asuma', 'maito-gai', 'maito-gai-s', 'gekko-hayate', 'mitarashi-anko',
    'shizune', 'pakkun', 'jiraiya', 'jiraiya-2', 'tsunade',
    // Hokage
    'sarutobi-hiruzen', 'sandaime-hokage', 'shodai-hokage', 'nidaime-hokage',
    'edo-tensei-hashirama', 'edo-tensei-tobirama', 'namikaze-minato', 'young-minato',
    // The past
    'young-kakashi', 'uchiha-obito', 'nohara-rin', 'young-kushina', 'young-itachi',
]);
const teamMinatoStudentIds = new Set(['young-kakashi', 'uchiha-obito', 'nohara-rin']);
const team7Ids = new Set([
    'uzumaki-naruto', 'uchiha-sasuke', 'haruno-sakura',
    'kyuubi-naruto', 'cursed-seal-lv1-sasuke', 'cursed-seal-sasuke',
]);
const sandNinjaIds = new Set([
    'gaara-of-the-desert', 'kid-gaara', 'shukaku-gaara', 'rehabilitated-gaara', 'kazekage-gaara',
    'kankuro', 'kankuro-s', 'temari', 'temari-s', 'baki', 'yashamaru',
]);
const soundNinjaIds = new Set([
    'dosu-kinuta', 'zaku-abumi', 'tsuchi-kin', 'akadou-yoroi', 'tsurugi-misumi',
    'jirobo', 'jiroubou', 'kidomaru', 'kidoumaru', 'sakon-and-ukon', 'tayuya', 'kimimaro',
    'yakushi-kabuto', 'yakushi-kabuto-s', 'orochimaru', 'orochimaru-s', 'shiore-orochimaru',
]);

// Groups that are a fixed set of people. "Win with a whole team from a group" needs one of each
// person, so two forms of the same person (Rock Lee and Drunken Lee) don't fill two places.
const groupMembers = {
    'exam-team-7': [['uzumaki-naruto'], ['uchiha-sasuke'], ['haruno-sakura']],
    'team-8': [['inuzuka-kiba'], ['aburame-shino'], ['hyuuga-hinata']],
    'team-9': [['rock-lee', 'drunken-lee'], ['neji-hyuuga'], ['tenten']],
    'team-10': [['nara-shikamaru'], ['akimichi-chouji', 'butterfly-chouji'], ['yamanaka-ino']],
    sannin: [['jiraiya', 'jiraiya-2'], ['tsunade'], ['orochimaru', 'orochimaru-s', 'shiore-orochimaru']],
};
// Older names for the exam teams. 'exam-team-9' and 'exam-team-10' had their members swapped
// (Shikamaru's team is Team 10, Lee's is Team 9); goals saved with them keep counting the same people.
const legacyGroupAliases = {
    'exam-team-8': 'team-8',
    'exam-team-9': 'team-10',
    'exam-team-10': 'team-9',
};

const getMissionCharacterTags = (character) => {
    const id = character?.characterId;
    const tags = new Set(character?.tags || []);
    if (tags.has('konoha-genin') || konohaNinjaIds.has(id)) tags.add('konoha-ninja');
    if (!tags.has('konoha-ninja')) tags.add('non-konoha-ninja');
    if (tags.has('konoha-ninja') && !teamMinatoStudentIds.has(id)) tags.add('konoha-ninja-outside-team-minato');
    if (team7Ids.has(id)) tags.add('team-7');
    if (sandNinjaIds.has(id)) tags.add('sand-ninja');
    if (soundNinjaIds.has(id)) tags.add('sound-ninja');
    if (sandNinjaIds.has(id) || soundNinjaIds.has(id)) tags.add('sound-or-sand-ninja');
    for (const [groupTag, members] of Object.entries(groupMembers)) {
        if (members.some((ids) => ids.includes(id))) tags.add(groupTag);
    }
    for (const [legacyTag, groupTag] of Object.entries(legacyGroupAliases)) {
        if (tags.has(groupTag)) tags.add(legacyTag);
    }
    return tags;
};

// For fixed-member groups: does this team have one of each person? Other groups: always true.
const teamCoversGroupMembers = (tag, characterIds) => {
    const members = groupMembers[legacyGroupAliases[tag] || tag];
    if (!members) return true;
    const ids = new Set(characterIds);
    return members.every((options) => options.some((id) => ids.has(id)));
};

module.exports = { getMissionCharacterTags, teamCoversGroupMembers };
