// One-time migration (Nov 29), field-level: only the fields named here change; art, costs,
// cooldowns, health and every other admin edit are kept.
//   Kurama               Finished on top of the version admins built in the Character Editor.
//                        Savage Claw deals 35 instead of 25 to enemies at 50 health or less, Tail
//                        Sweep stuns enemies at 50 health or less, and both add to one Calamity
//                        of the Nine-Tails stack (each skill had made its own). Bijuu Dama no
//                        longer gains a stack itself; it needs 1 stack, counts every stack, ignores
//                        invulnerability at 2 or more, and spends them after its damage.
//   Rehabilitated Gaara, Tayuya, Tsunade, Shizune
//                        The Nov 28 updates (finished kits, then rewritten descriptions) skipped
//                        them: they were not on data/activeRoster.js, so deploys had no file version
//                        to copy from. They are on the list now; this applies both updates.
const { applyFinishedCharacters1128 } = require('./finishedCharacters1128');
const { applyDescriptionUpdate1128 } = require('./descriptionUpdate1128');

const CHARACTER_UPDATES_1129_MIGRATION_ID = 'kurama-and-roster-list-fix-2026-11-29';
const RETRY_1128_IDS = ['rehabilitated-gaara', 'tayuya', 'tsunade', 'shizune'];
const CHARACTER_UPDATES_1129_CHARACTER_IDS = ['kurama', ...RETRY_1128_IDS];

const KURAMA_SKILL_FIELDS = ['skilldescription', 'effects', 'actorCondition', 'ignoreInvulnerabilityAtStacks'];

const clone = (value) => (value === undefined ? undefined : structuredClone(value));
const applyKurama = (entry, seed) => {
    const seedSkills = new Map((Array.isArray(seed.skills) ? seed.skills : []).map((skill) => [skill?.id, skill]));
    const next = {
        ...entry,
        skills: (Array.isArray(entry.skills) ? entry.skills : []).map((skill) => {
            const from = seedSkills.get(skill?.id);
            if (!from) return skill;
            const updated = { ...skill };
            KURAMA_SKILL_FIELDS.forEach((field) => {
                if (from[field] === undefined) delete updated[field];
                else updated[field] = clone(from[field]);
            });
            return updated;
        }),
    };
    if (entry.passive && seed.passive) next.passive = { ...entry.passive, description: seed.passive.description };
    return next;
};

const applyCharacterUpdates1129 = (entry, seedEntry) => {
    const characterId = entry?.characterId;
    if (!seedEntry || !CHARACTER_UPDATES_1129_CHARACTER_IDS.includes(characterId)) return entry;
    if (characterId === 'kurama') return applyKurama(entry, seedEntry);
    return applyDescriptionUpdate1128(applyFinishedCharacters1128(entry, seedEntry), seedEntry);
};

module.exports = {
    CHARACTER_UPDATES_1129_MIGRATION_ID,
    CHARACTER_UPDATES_1129_CHARACTER_IDS,
    applyCharacterUpdates1129,
};
