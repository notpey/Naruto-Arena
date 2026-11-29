// One-time migration: Rehabilitated Gaara, Tayuya, Tsunade and Shizune finished on top of the
// live versions admins built in the Character Editor. Field-level: each change copies only the
// fields it names from the character files, so stored art and any other admin edits are kept.
//   Rehabilitated Gaara  Sand Cleanse: stuns no longer stop him; the skills they lock cost 1 more
//                        random chakra instead (it was a placeholder quest that only ignored
//                        partial stuns). Quicksand Waterfall Flow marks its targets for 10 more
//                        damage from Gaara. Sand Mastery's damage is physical and ends if he dies.
//   Tayuya               Cursed Seal counts enemies stunned by her team (it counted any skills
//                        she used). Summoning: Doki's effects end if she dies. Phantom Sound
//                        Chains keeps Demonic Flute Genjutsu's cooldown.
//   Tsunade              Legendary Sannin: a Major Summoning by her or an ally makes her
//                        invulnerable for 1 turn. Katsuyu's healing ends if she dies.
//   Shizune              Tonton Assist!: Tonton targets a random enemy each turn (90% of the time);
//                        allies who use a skill on it heal 5 (it was a flat 5 healing each turn).
const FINISHED_CHARACTERS_1128_MIGRATION_ID = 'finished-gaara-tayuya-tsunade-shizune-2026-11-28';
const FINISHED_CHARACTERS_1128_CHARACTER_IDS = ['rehabilitated-gaara', 'tayuya', 'tsunade', 'shizune'];

const clone = (value) => (value === undefined ? undefined : structuredClone(value));
const seedSkill = (seed, skillId) => (Array.isArray(seed?.skills) ? seed.skills.find((skill) => skill?.id === skillId) : null);
// Copies the named fields of one skill from the seed.
const copySkillFields = (entry, seed, skillId, fields) => ({
    ...entry,
    skills: (Array.isArray(entry.skills) ? entry.skills : []).map((skill) => {
        const from = seedSkill(seed, skillId);
        if (skill?.id !== skillId || !from) return skill;
        const next = { ...skill };
        fields.forEach((field) => {
            if (from[field] === undefined) delete next[field];
            else next[field] = clone(from[field]);
        });
        return next;
    }),
});
// Copies the named passive fields from the seed (a field the seed lacks is removed).
const copyPassiveFields = (entry, seed, fields) => {
    if (!entry.passive || !seed?.passive) return entry;
    const passive = { ...entry.passive };
    fields.forEach((field) => {
        if (seed.passive[field] === undefined) delete passive[field];
        else passive[field] = clone(seed.passive[field]);
    });
    return { ...entry, passive };
};
const copyStartStatuses = (entry, seed) => {
    const next = { ...entry };
    if (Array.isArray(seed?.startStatuses) && seed.startStatuses.length) next.startStatuses = clone(seed.startStatuses);
    else delete next.startStatuses;
    return next;
};

const FIXES = {
    'rehabilitated-gaara': (entry, seed) => {
        let next = copySkillFields(entry, seed, 'rehabilitated-gaara-quicksand-waterfall', ['skilldescription', 'effects']);
        next = copySkillFields(next, seed, 'rehabilitated-gaara-sand-mastery', ['effects']);
        next = copyPassiveFields(next, seed, ['awakening']);
        return copyStartStatuses(next, seed);
    },
    tayuya: (entry, seed) => {
        let next = copySkillFields(entry, seed, 'tayuya-summoning-doki', ['effects']);
        next = copySkillFields(next, seed, 'tayuya-demonic-flute-phantom-sound-chains', ['useBaseSkillCooldown']);
        return copyPassiveFields(next, seed, ['awakening']);
    },
    tsunade: (entry, seed) => {
        const next = copySkillFields(entry, seed, 'tsunade-major-summoning-katsuyu', ['effects']);
        return copyPassiveFields(next, seed, ['rules']);
    },
    shizune: (entry, seed) => copyStartStatuses(copyPassiveFields(entry, seed, ['rules']), seed),
};

const applyFinishedCharacters1128 = (entry, seedEntry) => {
    const fix = FIXES[entry?.characterId];
    return fix && seedEntry ? fix(entry, seedEntry) : entry;
};

module.exports = {
    FINISHED_CHARACTERS_1128_MIGRATION_ID,
    FINISHED_CHARACTERS_1128_CHARACTER_IDS,
    applyFinishedCharacters1128,
};
