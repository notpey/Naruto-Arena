// One-time migration (Nov 30), field-level: only the effects and settings named here change; art,
// costs, health, descriptions and every other admin edit are kept. Each fix checks the live data
// first and leaves a character alone if it no longer has the problem (or an admin already fixed it).
//   Kidōmaru             Rain of Spiders (it had no effects) puts Tangled Trap and Golden Kunai Trap
//                        on every enemy. Golden Kunai Trap freezes the cooldowns of whoever sets it
//                        off (it froze them right away), and it turns back into Tangled Trap by
//                        ending Tangled Trap's swap, so slot 3 no longer gets stuck.
//   Shodai Hokage        Tree Strangulation's stun lands the following turn for 1 turn (it was a
//                        2-turn stun from the start). Jutsu of Life works: each turn, allies with any
//                        destructible defense heal 5.
//   Cursed Seal Sasuke Lv. 2
//                        Corrupted Sharingan's second and third uses share its 2-turn cooldown. The
//                        quest is completed by using Corrupted Chidori on an enemy in Dark Void (it
//                        was a test: "on a kill"). Dark Void seals Sasuke and the enemy off from
//                        every skill but Corrupted Chidori.
//   Hoshigaki Kisame     Samehada's bleed ends when the bleeding enemy is healed.
//   Cursed Seal Sasuke   Void Sharingan's tooltip says the countered enemy's skill makes Revenge
//                        Chidori cost 1 less random chakra.
//   Kimimaro, Sandaime Hokage, Shodai Hokage, Cursed Seal Sasuke Lv. 2
//                        Damage that lands on a later turn uses the user's damage bonuses (Harden
//                        Bones' +5 now raises Dance of the Seedling Fern).

const DATA_FIXES_1130_MIGRATION_ID = 'kidomaru-shodai-sasuke-kisame-delayed-damage-2026-11-30';
const DATA_FIXES_1130_CHARACTER_IDS = ['kidomaru', 'shodai-hokage', 'cursed-seal-sasuke-lvl-2-v2', 'hoshigaki-kisame',
    'kimimaro', 'sandaime-hokage', 'cursed-seal-sasuke'];

const clone = (value) => structuredClone(value);
const findSkill = (entry, id) => (Array.isArray(entry.skills) ? entry.skills : []).find((skill) => skill?.id === id) || null;
const mapSkills = (entry, change) => ({ ...entry, skills: (entry.skills || []).map((skill) => (skill ? change(clone(skill)) || skill : skill)) });
const isStatus = (effect, statusId) => effect?.type === 'apply_status' && effect.statusId === statusId;

// Damage inside a "later" status uses the user's damage bonuses when it lands.
const BONUS_DELAYED_SKILLS = {
    kimimaro: ['kimimaro-dance-of-the-camellia', 'kimimaro-dance-of-the-seedling-fern'],
    'sandaime-hokage': ['sandaime-hokage-fire-dragon-flame-missile'],
    'shodai-hokage': ['shodai-hokage-tree-wave-destruction', 'shodai-hokage-tree-strangulation-transformed'],
    'cursed-seal-sasuke-lvl-2-v2': ['cursed-seal-sasuke-lvl-2-v2-dark-void'],
};
const withDelayedDamageBonuses = (entry) => {
    const skillIds = BONUS_DELAYED_SKILLS[entry.characterId] || [];
    return mapSkills(entry, (skill) => {
        if (!skillIds.includes(skill.id)) return null;
        (skill.effects || []).forEach((effect) => {
            const inner = effect?.type === 'apply_status' && Array.isArray(effect.metadata?.onExpireEffects)
                && effect.metadata.onExpireEffects.length === 1 ? effect.metadata.onExpireEffects[0] : null;
            if (inner?.type !== 'damage') return;
            inner.metadata = { ...(inner.metadata || {}), sourceDamageBonuses: true };
        });
        return skill;
    });
};

// ---------------------------------------------------------------- Kidōmaru
const TANGLED = 'kidomaru-tangled-trap';
const GOLDEN = 'kidomaru-golden-kunai-trap';
const RAIN = 'kidomaru-rain-of-spiders';
const TANGLED_SWAP = 'kidomaru_tangled_trap_transform';
const GOLDEN_TRAP = 'kidomaru_golden_kunai_trap_trap';
const GOLDEN_FREEZE = 'kidomaru_golden_kunai_trap_freezecooldowns';
const freezeFor = (statusId) => ({
    type: 'apply_status', statusId, duration: 1,
    metadata: { harmful: true, turnDurationAnchor: 'source_turn', freezeCooldowns: true,
        tooltipText: "This character's cooldowns are frozen: they don't count down." },
});
const fixGoldenKunaiTrap = (skill) => {
    const effects = skill.effects || [];
    const trap = effects.find((effect) => isStatus(effect, GOLDEN_TRAP));
    if (!trap?.metadata) return skill;
    let next = effects;
    // "If they use a skill, they have their cooldowns paralyzed": on whoever sets it off.
    if (!Array.isArray(trap.metadata.counterEffectsToAttacker)) {
        const freeze = effects.find((effect) => isStatus(effect, GOLDEN_FREEZE) && effect.condition?.statusId === GOLDEN_TRAP);
        if (freeze) {
            trap.metadata.counterEffectsToAttacker = [freezeFor(`${GOLDEN_FREEZE}_on_trigger`)];
            trap.metadata.tooltipText = 'If this character uses any skill, it still works, they take 20 damage, and their cooldowns are frozen for 1 turn.';
            next = next.filter((effect) => effect !== freeze);
        }
    }
    // Turning back into Tangled Trap ends Tangled Trap's swap instead of swapping again.
    next = next.map((effect) => {
        const swaps = effect?.type === 'apply_status' ? effect.metadata?.skillReplacements : null;
        if (!swaps || Object.keys(swaps).length !== 1 || swaps[GOLDEN] !== TANGLED) return effect;
        return { type: 'remove_status', statusId: TANGLED_SWAP, scope: 'self' };
    });
    return { ...skill, effects: next };
};
const buildRainOfSpiders = (entry, skill) => {
    if (Array.isArray(skill.effects) && skill.effects.length) return skill;
    const tangled = findSkill(entry, TANGLED);
    const golden = findSkill(entry, GOLDEN);
    const tangledParts = (tangled?.effects || []).filter((effect) => effect?.type === 'apply_status' && effect.scope === 'target' && !effect.condition);
    const trap = (golden?.effects || []).find((effect) => isStatus(effect, GOLDEN_TRAP));
    if (!tangledParts.length || !trap) return skill;
    const rename = (effect, statusId) => {
        const copy = clone(effect);
        copy.statusId = statusId;
        copy.scope = 'target';
        copy.metadata = { ...copy.metadata, invisible: true, hideTooltipFromUnitOwner: true };
        return copy;
    };
    const effects = tangledParts.map((effect) => rename(effect, effect.statusId.replace('kidomaru_tangled_trap_', 'kidomaru_rain_of_spiders_')));
    const rainTrap = rename(trap, 'kidomaru_rain_of_spiders_trap');
    rainTrap.metadata.counterEffectsToAttacker = [freezeFor('kidomaru_rain_of_spiders_freezecooldowns')];
    rainTrap.metadata.tooltipText = 'If this character uses any skill, it still works, they take 20 damage, and their cooldowns are frozen for 1 turn.';
    effects.push(rainTrap);
    return { ...skill, effects };
};
const fixKidomaru = (entry) => {
    const withGolden = mapSkills(entry, (skill) => (skill.id === GOLDEN ? fixGoldenKunaiTrap(skill) : null));
    return mapSkills(withGolden, (skill) => (skill.id === RAIN ? buildRainOfSpiders(withGolden, skill) : null));
};

// ---------------------------------------------------------------- Shodai Hokage
const STRANGULATION = 'shodai-hokage-tree-strangulation';
const STRANGULATION_STUN = 'shodai_hokage_tree_strangulation_stun';
const JUTSU_OF_LIFE = 'shodai_hokage_jutsu_of_life_heal';
const fixStrangulation = (skill) => ({
    ...skill,
    effects: (skill.effects || []).map((effect) => {
        if (!isStatus(effect, STRANGULATION_STUN) || effect.metadata?.onExpireEffects || Number(effect.duration) !== 2) return effect;
        // "On the second turn, their Physical and Chakra skills are stunned for 1 turn."
        const { scope, ...stun } = effect;
        return {
            type: 'apply_status', statusId: 'shodai_hokage_tree_strangulation_later', duration: 1, scope: scope || 'target',
            metadata: { harmful: true, turnDurationAnchor: 'source_turn',
                tooltipText: "The following turn: The target's Physical and Chakra skills are stunned for 1 turn.",
                onExpireEffects: [{ ...stun, duration: 1 }] },
        };
    }),
});
const fixJutsuOfLife = (entry) => {
    const passive = entry.passive;
    if (!passive || (Array.isArray(passive.rules) && passive.rules.length)) return entry;
    return { ...entry, passive: { ...passive, rules: [{
        when: { event: 'matchStart' },
        do: [{ type: 'apply_status', statusId: JUTSU_OF_LIFE, duration: 99, on: 'allies',
            metadata: { helpful: true, turnEndHealFlat: 5, activeOnlyWhileOwnerHasDestructibleDefense: true, removeOnSourceDeath: true,
                tooltipText: 'While this character has destructible defense, they heal 5 health each turn.' } }],
    }] } };
};
const fixShodai = (entry) => fixJutsuOfLife(mapSkills(entry, (skill) => (skill.id === STRANGULATION ? fixStrangulation(skill) : null)));

// ---------------------------------------------------------------- Cursed Seal Sasuke Lv. 2
const CSS2 = 'cursed-seal-sasuke-lvl-2-v2';
const SHARINGAN_USES = [`${CSS2}-corrupted-chidori-transformed`, `${CSS2}-corrupted-sharingan-second-use-transformed`];
const CHIDORI = `${CSS2}-corrupted-chidori`;
const DARK_VOID = `${CSS2}-dark-void`;
const CSS2_STATUS = 'cursed_seal_sasuke_lvl_2_v2';
const fixCursedSealSasuke2 = (entry) => {
    const base = findSkill(entry, `${CSS2}-corrupted-sharingan`);
    const shared = Number(base?.cooldown) || 0;
    // The passive's chakra reward, from the test rule ("when Sasuke defeats an enemy").
    const testRule = (entry.passive?.rules || []).find((rule) => rule?.when?.event === 'ownerKills' && rule.do?.length === 1
        && rule.do[0]?.metadata?.turnEndGainChakra);
    const reward = testRule ? (({ on, ...status }) => status)(clone(testRule.do[0])) : null;
    let next = mapSkills(entry, (skill) => {
        if (SHARINGAN_USES.includes(skill.id) && shared > 0 && !(Number(skill.cooldown) > 0)) return { ...skill, cooldown: shared };
        if (skill.id !== DARK_VOID) return null;
        (skill.effects || []).forEach((effect) => {
            if (effect?.type !== 'apply_status' || !effect.metadata) return;
            const sealing = effect.statusId === `${CSS2_STATUS}_dark_void_stun` || effect.statusId === `${CSS2_STATUS}_dark_void_invulnerable`;
            if (sealing && !Array.isArray(effect.metadata.invulnerableToAllButSkillIds)) {
                effect.metadata.invulnerableToAllButSkillIds = [CHIDORI];
                effect.metadata.tooltipText = effect.statusId.endsWith('_stun')
                    ? 'This character is stunned and sealed in Dark Void: only Corrupted Chidori can reach them.'
                    : 'This character is invulnerable and sealed in Dark Void: only Corrupted Chidori can reach them.';
            }
            // Using Corrupted Chidori on the enemy in Dark Void completes the quest: Sasuke gains a
            // chakra each turn for the rest of the match.
            if (effect.statusId === `${CSS2_STATUS}_dark_void_stun` && reward && !Array.isArray(effect.metadata.rules)) {
                effect.metadata.rules = [{ when: { event: 'enemySkillOnOwner', skillIds: [CHIDORI] }, do: [{ ...reward, on: 'attacker' }], once: true }];
                const gain = Number(reward.metadata?.turnEndGainChakra?.amount) || 1;
                effect.metadata.tooltipText += ` If Corrupted Chidori hits them, Sasuke gains ${gain} random chakra each turn for the rest of the match.`;
            }
        });
        return skill;
    });
    const moved = (findSkill(next, DARK_VOID)?.effects || []).some((effect) => Array.isArray(effect?.metadata?.rules));
    if (testRule && reward && moved) {
        const rules = next.passive.rules.filter((rule) => rule !== testRule);
        const passive = { ...next.passive };
        if (rules.length) passive.rules = rules; else delete passive.rules;
        next = { ...next, passive };
    }
    return next;
};

// ---------------------------------------------------------------- Hoshigaki Kisame
const KISAME_BLEEDS = ['hoshigaki_kisame_samehada_slash_damageovertime', 'hoshigaki_kisame_samehada_shred_damageovertime',
    'hoshigaki_kisame_samehada_shred_damageovertime_2'];
const fixKisame = (entry) => mapSkills(entry, (skill) => {
    let changed = false;
    (skill.effects || []).forEach((effect) => {
        if (effect?.type === 'apply_status' && KISAME_BLEEDS.includes(effect.statusId) && effect.metadata && effect.metadata.endsWhenHealed !== true) {
            effect.metadata.endsWhenHealed = true;
            changed = true;
        }
    });
    return changed ? skill : null;
});

// ---------------------------------------------------------------- Cursed Seal Sasuke
const VOID_SHARINGAN_TIP = 'The first harmful non-Strategic skill this character uses is countered.';
const fixVoidSharingan = (entry) => mapSkills(entry, (skill) => {
    if (skill.id !== 'cursed-seal-sasuke-void-sharingan') return null;
    const counter = (skill.effects || []).find((effect) => effect?.metadata?.tooltipText === VOID_SHARINGAN_TIP
        && effect.metadata.counterApplyStatusToSourceOwner);
    if (!counter) return null;
    const discount = Object.values(counter.metadata.counterApplyStatusToSourceOwner.metadata?.randomCostReductionForSkillIds || {})[0];
    if (!(Number(discount) > 0)) return null;
    counter.metadata.tooltipText = `The first harmful non-Strategic skill this character uses is countered, and Revenge Chidori costs Sasuke ${discount} less random chakra for 1 turn.`;
    return skill;
});

const applyDataFixes1130 = (entry) => {
    if (!entry || !DATA_FIXES_1130_CHARACTER_IDS.includes(entry.characterId)) return entry;
    let next = withDelayedDamageBonuses(entry);
    if (entry.characterId === 'kidomaru') next = fixKidomaru(next);
    if (entry.characterId === 'shodai-hokage') next = fixShodai(next);
    if (entry.characterId === CSS2) next = fixCursedSealSasuke2(next);
    if (entry.characterId === 'hoshigaki-kisame') next = fixKisame(next);
    if (entry.characterId === 'cursed-seal-sasuke') next = fixVoidSharingan(next);
    return next;
};

module.exports = { DATA_FIXES_1130_MIGRATION_ID, DATA_FIXES_1130_CHARACTER_IDS, applyDataFixes1130 };
