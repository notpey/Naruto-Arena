// One-time migration (Nov 30, later), field-level: adds the effects the new characters' kits
// describe but didn't have yet. Only the skills and statuses named here change; art, costs,
// descriptions and every other admin edit are kept. Each fix checks the live data first and leaves
// a character alone if it already has the effect (an admin may have built it meanwhile).
//   Jiraiya              Summoning: Toad Mouth Bind: for 2 turns, an ally damaged by a Physical skill
//                        becomes invulnerable for 1 turn.
//   Kidōmaru             Summoning: Kyodaigumo puts Tangled Trap and Golden Kunai Trap on random
//                        enemies every turn. Spider War Bow: Terrible Split deals 10 more to an
//                        enemy who set off either trap last turn, and a kill refreshes its cooldown.
//   Kimimaro             Harden Bones adds up. Dance of the Camellia's invulnerability is to Physical
//                        skills only. Dance of the Seedling Fern's counter stuns the countered enemy's
//                        Physical and Strategic skills for 1 turn.
//   Sandaime Hokage      Dead Demon Consuming Seal can't be removed or ignored. Summoning: Enma: enemies
//                        who use a skill on his team take 5 piercing physical damage, and Enma Assist
//                        (his passive) works: the first time he would be killed, he survives at 20.
//   Hoshigaki Kisame     Samehada Guard: enemies who use a Physical skill on him this turn are hit by
//                        Samehada Slash (10 physical damage and its bleed).
//   Jirōbō               Earth Prison: after the first turn, each turn it lasts adds 5 to his damage
//                        for the rest of the match.
//   Kid Gaara            Dune Funeral's extra 10 damage lands the following turn.
const { setDelay, setStatusOption, contextFor } = require('../character-sentences');

const ROSTER_FEEDBACK_1130_MIGRATION_ID = 'new-roster-feedback-2026-11-30';
const ROSTER_FEEDBACK_1130_CHARACTER_IDS = ['jiraiya-2', 'kidomaru', 'kimimaro', 'sandaime-hokage', 'hoshigaki-kisame', 'jirobo', 'kid-gaara'];

const clone = (value) => structuredClone(value);
const statusOf = (skill, statusId) => (skill?.effects || []).find((effect) => effect?.type === 'apply_status' && effect.statusId === statusId) || null;
const hasStatusId = (value, statusId) => JSON.stringify(value || {}).includes(`"${statusId}"`);
// Runs change(skill) on a copy of the named skill; it returns false to leave the character as it was.
const editSkill = (entry, skillId, change) => {
    let edited = false;
    const skills = (entry.skills || []).map((skill) => {
        if (skill?.id !== skillId) return skill;
        const copy = clone(skill);
        if (change(copy) === false) return skill;
        edited = true;
        return copy;
    });
    return edited ? { ...entry, skills } : entry;
};

// ---------------------------------------------------------------- Jiraiya
const TOAD_GUARD = 'jiraiya_2_summoning_toad_mouth_bind_guard';
const fixJiraiya = (entry) => editSkill(entry, 'jiraiya-2-summoning-toad-mouth-bind', (skill) => {
    if (hasStatusId(skill, TOAD_GUARD)) return false;
    skill.effects.push({
        type: 'apply_status', statusId: TOAD_GUARD, duration: 2, scope: 'all-allies',
        metadata: {
            helpful: true, removeOnSourceDeath: true,
            tooltipText: 'If this character is damaged by a Physical skill, they become invulnerable for 1 turn.',
            rules: [{
                when: { event: 'damaged', classesAny: ['Physical'], fromEnemyOnly: true },
                do: [{ type: 'apply_status', statusId: 'jiraiya_2_toad_mouth_bind_invulnerable', duration: 1, on: 'owner',
                    metadata: { helpful: true, invulnerable: true, tooltipText: 'This character is invulnerable.' } }],
            }],
        },
    });
    return true;
});

// ---------------------------------------------------------------- Kidōmaru
const SPRUNG = 'kidomaru_trap_sprung';
const SUMMON = 'kidomaru-summoning-kyodaigumo';
const TERRIBLE_SPLIT = 'kidomaru-spider-war-bow-terrible-split';
const SUMMON_STATUS = 'kidomaru_summoning_kyodaigumo_spiders';
// The mark a trap leaves on whoever sets it off, so Terrible Split can find them the next turn.
const sprungMark = () => ({
    type: 'apply_status', statusId: SPRUNG, duration: 1,
    metadata: { harmful: true, turnDurationAnchor: 'source_turn', invisible: true, hideTooltipFromUnitOwner: true,
        tooltipText: 'This character set off one of Kidōmaru\'s traps: Spider War Bow: Terrible Split deals 10 more damage to them.' },
});
// Tangled Trap: "if they use a skill this turn" also leaves the mark.
const markWhenTangledIsUsed = (status) => {
    if (!status?.metadata || Array.isArray(status.metadata.rules)) return;
    status.metadata.rules = [{ when: { event: 'ownerUsesSkill' }, do: [{ ...sprungMark(), on: 'owner' }] }];
};
// Golden Kunai Trap: whoever sets it off is also marked.
const markWhenGoldenSprings = (trap) => {
    const list = trap?.metadata?.counterEffectsToAttacker;
    if (!Array.isArray(list) || list.some((effect) => effect?.statusId === SPRUNG)) return;
    list.push(sprungMark());
};
const fixKidomaruTraps = (entry) => {
    let next = entry;
    [['kidomaru-tangled-trap', 'kidomaru_tangled_trap_cooldownpenalty'], ['kidomaru-rain-of-spiders', 'kidomaru_rain_of_spiders_cooldownpenalty']]
        .forEach(([skillId, statusId]) => { next = editSkill(next, skillId, (skill) => { markWhenTangledIsUsed(statusOf(skill, statusId)); }); });
    [['kidomaru-golden-kunai-trap', 'kidomaru_golden_kunai_trap_trap'], ['kidomaru-rain-of-spiders', 'kidomaru_rain_of_spiders_trap']]
        .forEach(([skillId, statusId]) => { next = editSkill(next, skillId, (skill) => { markWhenGoldenSprings(statusOf(skill, statusId)); }); });
    return next;
};
const fixKyodaigumo = (entry) => {
    const tangled = (entry.skills || []).find((skill) => skill?.id === 'kidomaru-tangled-trap');
    const golden = (entry.skills || []).find((skill) => skill?.id === 'kidomaru-golden-kunai-trap');
    const penalty = statusOf(tangled, 'kidomaru_tangled_trap_cooldownpenalty');
    const weaken = statusOf(tangled, 'kidomaru_tangled_trap_weaken');
    const trap = statusOf(golden, 'kidomaru_golden_kunai_trap_trap');
    if (!penalty || !weaken || !trap) return entry;
    return editSkill(entry, SUMMON, (skill) => {
        if (hasStatusId(skill, SUMMON_STATUS)) return false;
        // Tangled Trap's two parts as one status, so both land on the same random enemy.
        // Placed as Kidōmaru's turn ends (fresh: that same turn end doesn't count it down), they last
        // through the enemy's next turn.
        const tangledOnEnemy = { type: 'apply_status', statusId: 'kidomaru_kyodaigumo_tangled_trap', duration: 1, on: 'randomEnemy', fresh: true,
            metadata: { harmful: true, turnDurationAnchor: 'source_turn', invisible: true, hideTooltipFromUnitOwner: true,
                usedSkillCooldownIncrease: penalty.metadata.usedSkillCooldownIncrease,
                nonAfflictionDamageDebuffFlat: weaken.metadata.nonAfflictionDamageDebuffFlat,
                tooltipText: `This character deals ${weaken.metadata.nonAfflictionDamageDebuffFlat} less non-affliction damage, and any skill they use has its cooldown increased by ${penalty.metadata.usedSkillCooldownIncrease}.` } };
        markWhenTangledIsUsed(tangledOnEnemy);
        const goldenOnEnemy = { ...clone(trap), statusId: 'kidomaru_kyodaigumo_golden_kunai_trap', on: 'randomEnemy', fresh: true };
        delete goldenOnEnemy.scope;
        goldenOnEnemy.metadata = { ...goldenOnEnemy.metadata, invisible: true };
        markWhenGoldenSprings(goldenOnEnemy);
        skill.effects.push({
            type: 'apply_status', statusId: SUMMON_STATUS, duration: 99, scope: 'self',
            metadata: { helpful: true, removeOnSourceDeath: true, cannotBeCleansed: true,
                tooltipText: `Each turn, Kidōmaru uses Tangled Trap and Golden Kunai Trap on random enemies: one deals ${weaken.metadata.nonAfflictionDamageDebuffFlat} less non-affliction damage and has its cooldowns increased by ${penalty.metadata.usedSkillCooldownIncrease} for 1 turn; the other takes ${trap.metadata.counterDamage} damage and has its cooldowns frozen if they use a skill.`,
                rules: [{ when: { event: 'turnEnds' }, do: [tangledOnEnemy] }, { when: { event: 'turnEnds' }, do: [goldenOnEnemy] }] },
        });
        return true;
    });
};
const fixTerribleSplit = (entry) => {
    let next = editSkill(entry, TERRIBLE_SPLIT, (skill) => {
        if (JSON.stringify(skill.effects || []).includes(SPRUNG)) return false;
        const main = (skill.effects || []).find((effect) => effect?.type === 'damage' && !effect.condition);
        if (!main) return false;
        skill.effects.push({ ...clone(main), amount: 10, condition: { scope: 'target', statusId: SPRUNG } });
        return true;
    });
    // "If this skill kills, its cooldown is refreshed."
    const rules = Array.isArray(next.passive?.rules) ? next.passive.rules : [];
    if (next.passive && !rules.some((rule) => JSON.stringify(rule).includes(TERRIBLE_SPLIT))) {
        next = { ...next, passive: { ...next.passive, rules: [...rules, {
            when: { event: 'ownerKills', relation: 'enemy', skillIds: [TERRIBLE_SPLIT] },
            do: [{ type: 'clear_cooldown', skillIds: [TERRIBLE_SPLIT], on: 'owner' }],
        }] } };
    }
    return next;
};
const fixKidomaru = (entry) => fixTerribleSplit(fixKyodaigumo(fixKidomaruTraps(entry)));

// ---------------------------------------------------------------- Kimimaro
const fixKimimaro = (entry) => {
    let next = editSkill(entry, 'kimimaro-harden-bones', (skill) => {
        const lasting = (skill.effects || []).filter((effect) => effect?.type === 'apply_status' && !Array.isArray(effect.metadata?.mergeNumericAddKeys));
        if (!lasting.length) return false;
        lasting.forEach((effect) => setStatusOption(effect, 'stack', true));
        return true;
    });
    next = editSkill(next, 'kimimaro-dance-of-the-camellia', (skill) => {
        const later = statusOf(skill, 'kimimaro_dance_of_the_camellia_later_2');
        const inner = later?.metadata?.onExpireEffects?.[0];
        if (!inner?.metadata || inner.metadata.invulnerable !== true) return false;
        delete inner.metadata.invulnerable;
        inner.metadata.invulnerableToSkillClasses = ['Physical'];
        inner.metadata.tooltipText = 'This character is invulnerable to Physical skills.';
        later.metadata.tooltipText = 'The following turn: Kimimaro becomes invulnerable to Physical skills for 1 turn.';
        return true;
    });
    next = editSkill(next, 'kimimaro-dance-of-the-seedling-fern', (skill) => {
        const counter = statusOf(skill, 'kimimaro_dance_of_the_seedling_fern_counter');
        if (!counter?.metadata || counter.metadata.counterStatusMetadata) return false;
        counter.metadata.counterStatusId = 'kimimaro_dance_of_the_seedling_fern_counter_stun';
        counter.metadata.counterStatusDuration = 1;
        counter.metadata.counterStatusMetadata = { harmful: true, cannotUseSkillClasses: ['physical', 'strategic'],
            tooltipText: "This character's Physical and Strategic skills are stunned." };
        counter.metadata.tooltipText = 'Every enemy who uses a harmful Physical skill on this character is countered: their skill is cancelled, and their Physical and Strategic skills are stunned for 1 turn.';
        return true;
    });
    return next;
};

// ---------------------------------------------------------------- Sandaime Hokage
const ENMA = 'sandaime-hokage-summoning-enma';
const ENMA_RETALIATION = 'sandaime_hokage_summoning_enma_retaliation';
const ENMA_ASSIST = 'sandaime_hokage_enma_assist';
const fixSandaime = (entry) => {
    let next = editSkill(entry, 'sandaime-hokage-dead-demon-consuming-seal', (skill) => {
        const statuses = (skill.effects || []).filter((effect) => effect?.type === 'apply_status' && effect.metadata);
        if (!statuses.length || statuses.every((effect) => effect.metadata.cannotBeRemoved)) return false;
        statuses.forEach((effect) => {
            effect.metadata.cannotBeRemoved = true;
            if (effect.metadata.harmful) effect.metadata.cannotBeIgnored = true;
        });
        return true;
    });
    next = editSkill(next, ENMA, (skill) => {
        if (hasStatusId(skill, ENMA_RETALIATION)) return false;
        skill.effects.push({
            type: 'apply_status', statusId: ENMA_RETALIATION, duration: 99, scope: 'all-allies',
            metadata: { helpful: true, onEnemySkillTargetedDamageToSourceAmount: 5,
                onEnemySkillTargetedDamageToSourceIgnoreDamageReduction: true, onEnemySkillTargetedDamageToSourceSkillClasses: ['Physical'],
                tooltipText: 'Enemies who use a skill on this character take 5 piercing physical damage.' },
        });
        return true;
    });
    // Enma Assist: while Enma is active, the first blow that would kill him leaves him at 1, and he
    // heals back to 20.
    next = editSkill(next, ENMA, (skill) => {
        if (hasStatusId(skill, ENMA_ASSIST)) return false;
        skill.effects.push({
            type: 'apply_status', statusId: ENMA_ASSIST, duration: 99, scope: 'self',
            metadata: { helpful: true, cannotBeCleansed: true, cannotBeRemoved: true, minimumHp: 1,
                tooltipText: 'Enma Assist: the first time a blow would kill this character, they stay at 1 health (below 2) and heal 19, back to 20.',
                rules: [{
                    when: { event: 'healthBelow', who: 'owner', below: 2 },
                    do: [{ type: 'heal', amount: 19, on: 'owner' }, { type: 'remove_status', statusId: ENMA_ASSIST, on: 'owner' }],
                    once: true,
                }] },
        });
        return true;
    });
    return next;
};

// ---------------------------------------------------------------- Kisame
const SAMEHADA_GUARD_COUNTER = 'hoshigaki_kisame_samehada_guard_counter';
const fixKisame = (entry) => editSkill(entry, 'hoshigaki-kisame-samehada-guard', (skill) => {
    if (hasStatusId(skill, SAMEHADA_GUARD_COUNTER)) return false;
    skill.effects.push({
        type: 'apply_status', statusId: SAMEHADA_GUARD_COUNTER, duration: 1, scope: 'self',
        metadata: {
            helpful: true, hideTooltipFromEnemy: true, invisible: true, triggerOnEnemyHarmfulSkill: true,
            triggerOnEnemyHarmfulSkillClassesAny: ['Physical'], counterCancelsSkill: false, trapReappliesSelf: true,
            counterDamage: 10, counterDamageSkillClasses: ['Physical'],
            counterEffectsToAttacker: [{
                type: 'apply_status', statusId: 'hoshigaki_kisame_samehada_guard_bleed', duration: 2,
                metadata: { harmful: true, turnDurationAnchor: 'source_turn', turnEndTrigger: 'source_turn', turnEndDamage: 5,
                    afflictionDamage: true, triggerOnApply: true, endsWhenHealed: true, tooltipText: 'This character takes 5 affliction damage each turn.' },
            }],
            tooltipText: 'Enemies who use a Physical skill on this character are hit by Samehada Slash: their skill still works, and they take 10 physical damage and bleed for 5 affliction damage each turn for 2 turns.',
        },
    });
    return true;
});

// ---------------------------------------------------------------- Jirōbō
const PRISON_GROWTH = 'jirobo_earth_prison_growth';
const fixJirobo = (entry) => editSkill(entry, 'jirobo-earth-prison-of-magnificent-nothingness', (skill) => {
    const defense = statusOf(skill, 'jirobo_earth_prison_of_magnificent_nothingness_defense');
    if (!defense?.metadata || Array.isArray(defense.metadata.rules)) return false;
    defense.metadata.tooltipText = `${defense.metadata.tooltipText || ''} While it lasts, Jirōbō's damage increases by 5 each turn, permanently.`.trim();
    defense.metadata.rules = [{
        when: { event: 'turnEnds' },
        do: [{ type: 'apply_status', statusId: PRISON_GROWTH, duration: 99, on: 'owner',
            metadata: { helpful: true, damageBonusFlat: 5, mergeNumericAddKeys: ['damageBonusFlat'], cannotBeCleansed: true,
                tooltipTextTemplate: 'This character deals {damageBonusFlat} additional damage.', tooltipText: 'This character deals 5 additional damage.' } }],
    }];
    return true;
});

// ---------------------------------------------------------------- Kid Gaara
const fixKidGaara = (entry) => editSkill(entry, 'kid-gaara-dune-funeral', (skill) => {
    const index = (skill.effects || []).findIndex((effect) => effect?.type === 'damage' && effect.condition?.statusId === 'kid_gaara_controlled_sand_binding_stun');
    if (index < 0) return false;
    return setDelay(skill.effects, index, 1, contextFor(entry, skill));
});

const FIXES = { 'jiraiya-2': fixJiraiya, kidomaru: fixKidomaru, kimimaro: fixKimimaro, 'sandaime-hokage': fixSandaime,
    'hoshigaki-kisame': fixKisame, jirobo: fixJirobo, 'kid-gaara': fixKidGaara };
const applyRosterFeedback1130 = (entry) => (entry && FIXES[entry.characterId] ? FIXES[entry.characterId](entry) : entry);

module.exports = { ROSTER_FEEDBACK_1130_MIGRATION_ID, ROSTER_FEEDBACK_1130_CHARACTER_IDS, applyRosterFeedback1130 };
