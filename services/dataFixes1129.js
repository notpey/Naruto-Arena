// One-time migration (Nov 29, evening), field-level: only the fields named here change; art,
// costs, cooldowns, health and every other admin edit are kept. Each fix checks the live data
// first and leaves a character alone if it no longer has the problem.
//   Orochimaru           Major Summoning: Manda now does what its description says: for the rest
//                        of the game his team gains 1 random chakra each turn (it used to be once),
//                        and only Kusanagi deals 10 extra damage (it used to be every skill).
//   Kid Gaara            Controlled Sand Binding's statuses are Control (they end if Gaara dies or
//                        is stunned), and Sand Dome's saved tooltip shows its 10 affliction defense.
//   Rehabilitated Gaara  Sand Mastery's statuses are Action (they end if Gaara dies).
//   Nara Shikamaru       The mark his passive places shows his current passive icon.
const { syncOngoingClass, refreshTemplatedTooltips } = require('../character-sentences');

const DATA_FIXES_1129_MIGRATION_ID = 'orochimaru-gaaras-shikamaru-data-fixes-2026-11-29';
const DATA_FIXES_1129_CHARACTER_IDS = ['orochimaru', 'kid-gaara', 'rehabilitated-gaara', 'nara-shikamaru'];

const MANDA_ID = 'orochimaru-major-summoning-manda';
const KUSANAGI_ID = 'orochimaru-kusanagi';
const MANDA_CHAKRA = {
    type: 'apply_status',
    statusId: 'orochimaru_manda_chakra_gain',
    duration: 99,
    scope: 'self',
    metadata: {
        helpful: true,
        turnEndGainChakra: { chakraType: 'random', amount: 1 },
        triggerOnApply: true,
        tooltipText: "This character's team gains 1 random chakra each turn.",
    },
};

const clone = (value) => structuredClone(value);

const fixOrochimaru = (entry) => ({
    ...entry,
    skills: (entry.skills || []).map((skill) => {
        if (skill?.id !== MANDA_ID || !Array.isArray(skill.effects)) return skill;
        const effects = skill.effects.map(clone);
        const hasRecurringChakra = effects.some((effect) => effect?.metadata?.turnEndGainChakra);
        // The one-time chakra becomes chakra every turn (the first one still comes this turn).
        const next = hasRecurringChakra ? effects : effects.flatMap((effect) =>
            (effect?.type === 'gain_chakra' && !effect.condition ? [clone(MANDA_CHAKRA)] : [effect]));
        if (!next.some((effect) => effect?.metadata?.turnEndGainChakra)) next.push(clone(MANDA_CHAKRA));
        // Every skill +10 becomes Kusanagi +10.
        next.forEach((effect) => {
            const metadata = effect?.type === 'apply_status' ? effect.metadata : null;
            if (!metadata || !(Number(metadata.damageBonusFlat) > 0) || metadata.skillDamageBonuses) return;
            metadata.skillDamageBonuses = { [KUSANAGI_ID]: Number(metadata.damageBonusFlat) };
            delete metadata.damageBonusFlat;
            metadata.tooltipText = `Kusanagi deals ${metadata.skillDamageBonuses[KUSANAGI_ID]} additional damage.`;
        });
        return { ...skill, effects: next };
    }),
});

const fixOngoingClassAndTooltips = (entry) => {
    const next = { ...entry, skills: (entry.skills || []).map((skill) => (skill ? clone(skill) : skill)) };
    next.skills.forEach((skill) => { if (skill) syncOngoingClass(skill); });
    refreshTemplatedTooltips(next);
    return next;
};

const fixShikamaruMark = (entry) => {
    const mark = entry.passive?.startApplyStatusToRandomEnemy;
    if (!mark?.metadata || !entry.passive.icon || mark.metadata.statusIcon === entry.passive.icon) return entry;
    return { ...entry, passive: { ...entry.passive, startApplyStatusToRandomEnemy: {
        ...mark, metadata: { ...mark.metadata, statusIcon: entry.passive.icon } } } };
};

const applyDataFixes1129 = (entry) => {
    switch (entry?.characterId) {
        case 'orochimaru': return fixOrochimaru(entry);
        case 'kid-gaara':
        case 'rehabilitated-gaara': return fixOngoingClassAndTooltips(entry);
        case 'nara-shikamaru': return fixShikamaruMark(entry);
        default: return entry;
    }
};

module.exports = { DATA_FIXES_1129_MIGRATION_ID, DATA_FIXES_1129_CHARACTER_IDS, applyDataFixes1129 };
