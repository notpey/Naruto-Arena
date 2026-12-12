const defaultCharacters = require("./data/characters/index.js");
const { createRuleRunner, hasRules } = require('./characterRules');

// Character Rules (characterRules.js) run only on statuses that carry `rules`; built on first use.
let ruleRunnerInstance = null;
const ruleRunner = () => {
    if (!ruleRunnerInstance) {
        ruleRunnerInstance = createRuleRunner({
            applyTriggeredEffectsFromStatus, applyStatus, ensureUnitStateShape, refreshDerivedStatusTooltips,
            isStatusActive: (status, unit) => isStatusActiveForMetadata(status, unit),
            // A cooldown reset aimed at the skill now being used is applied once its cooldown is set.
            deferCooldownClear: ({ state, skillId }) => {
                const use = activeResolution?.skillInUse;
                if (use && use.state === state && use.skillId === skillId) use.clearAfter = true;
            },
            completeQuest: ({ match, username, slot, passive }) => {
                const unit = match?.board?.[username]?.[slot];
                if (!unit) return;
                grantPassiveAwakening({ state: ensureUnitStateShape(unit), passive, username, slot, match });
            },
        });
    }
    return ruleRunnerInstance;
};

// Character Rules success events ('counterSucceeds', 'becomesInvulnerable', 'chakraRemoved'...):
// heard by every status with rules on the team of the unit that did it (actorUsername/actorSlot).
const fireSuccessEvent = (match, event, info) => {
    if (!match?.board || !info?.actorUsername || !Number.isInteger(info.actorSlot)) return;
    ruleRunner().fireBoard({ match, event, usernames: [info.actorUsername], info });
};

// Mission tracking (read by the server when a match ends). Record-only: nothing here changes a
// battle. Kept on unit.state like skillUses, so it survives a restart and is never sent to players.
const getUnitMissionStats = (unit) => {
    if (!unit || typeof unit !== 'object') return null;
    if (!unit.state || typeof unit.state !== 'object') return null;
    const stats = unit.state.missionStats && typeof unit.state.missionStats === 'object'
        ? unit.state.missionStats : {};
    if (!Array.isArray(stats.uses)) stats.uses = [];
    if (!Array.isArray(stats.kills)) stats.kills = [];
    stats.healsReceived = Math.max(0, Number(stats.healsReceived) || 0);
    stats.healthReceived = Math.max(0, Number(stats.healthReceived) || 0);
    stats.antiHeals = Math.max(0, Number(stats.antiHeals) || 0);
    unit.state.missionStats = stats;
    return stats;
};
const findBoardSlotForState = (match, targetState) => {
    for (const [username, units] of Object.entries(match?.board || {})) {
        const slot = (Array.isArray(units) ? units : []).findIndex((unit) => unit?.state === targetState);
        if (slot >= 0) return { username, slot };
    }
    return null;
};
// A status that stops or cuts healing, landed on an enemy: counted for the unit that applied it.
const noteMissionAntiHeal = ({ targetState, statusId, metadata, sourceUsername, sourceSlot } = {}) => {
    const match = activeResolution?.match;
    const multiplier = Number(metadata?.healReceivedMultiplier);
    if (!match?.board || !targetState || !sourceUsername || !Number.isInteger(sourceSlot)) return;
    if (!Number.isFinite(multiplier) || multiplier >= 1) return;
    if (!hasStatus(targetState, statusId)) return;
    const target = findBoardSlotForState(match, targetState);
    if (!target || target.username === sourceUsername) return;
    const stats = getUnitMissionStats(match.board?.[sourceUsername]?.[sourceSlot]);
    if (stats) stats.antiHeals += 1;
};

const DEFAULT_HP = 100;
// A status lasting this many turns or more is permanent: it never counts down.
const PERMANENT_STATUS_TURNS = 99;
const countDownRemainingTurns = (remaining) => {
    const turns = Number(remaining) || 0;
    return turns >= PERMANENT_STATUS_TURNS ? turns : turns - 1;
};
const getUnitMaxHp = (unit) => Math.max(1, Number(unit?.hpCap) || DEFAULT_HP);
// A character's maximum health (character.maxHealth, set in the Character Editor); 100 when unset.
const MAX_CHARACTER_HEALTH = 999;
const getCharacterMaxHealth = (character) => {
    const value = Math.round(Number(character?.maxHealth));
    return Number.isFinite(value) && value >= 1 ? Math.min(MAX_CHARACTER_HEALTH, value) : DEFAULT_HP;
};
// Health a unit starts the match with: full, unless its passive sets passive.startingHealth.
const getCharacterStartingHealth = (character, maxHp) => {
    const value = Math.round(Number(character?.passive?.startingHealth));
    return Number.isFinite(value) && value >= 1 ? Math.min(maxHp, value) : maxHp;
};
const chakraTypes = ['taijutsu', 'ninjutsu', 'bloodline', 'genjutsu'];

const createEmptyChakraCost = () => ({
    taijutsu: 0,
    ninjutsu: 0,
    bloodline: 0,
    genjutsu: 0,
});

const ensureUnitStateShape = (unit) => {
    if (!unit || typeof unit !== 'object') return { statuses: [], cooldowns: {}, skillUses: {} };
    if (!unit.state || typeof unit.state !== 'object') {
        unit.state = { statuses: [], cooldowns: {}, skillUses: {} };
    }
    if (!Array.isArray(unit.state.statuses)) {
        unit.state.statuses = [];
    }
    if (!unit.state.cooldowns || typeof unit.state.cooldowns !== 'object') {
        unit.state.cooldowns = {};
    }
    if (!unit.state.skillUses || typeof unit.state.skillUses !== 'object') {
        unit.state.skillUses = {};
    }
    if (!unit.state._cooldownsStartedThisTurn || typeof unit.state._cooldownsStartedThisTurn !== 'object') {
        unit.state._cooldownsStartedThisTurn = {};
    }
    if (typeof unit.state._lastEvadeTurnMarker !== 'string') {
        unit.state._lastEvadeTurnMarker = '';
    }
    if (!unit.state.snapshots || typeof unit.state.snapshots !== 'object') {
        unit.state.snapshots = {};
    }
    return unit.state;
};

// Dependent statuses: a status ends once its parent status is gone.
//   endsWithCasterStatusId: the parent is a status on the character who applied this one (Earth
//     Prison's chakra drain on an enemy ends when Jirobo's prison defense is gone or he dies).
//   endsWithOwnerStatusId: the parent is a status on the holder itself.
//   endsWithPlacedStatusId: the parent is a status the same user placed on anyone (Gaara can't use
//     Constricting Sand Prison again while any enemy still carries it).
// The parent only counts if it is still in force (a defense-only status with no defense left is not).
const endDependentStatuses = (match) => {
    Object.entries(match?.board || {}).forEach(([username, units]) => {
        (Array.isArray(units) ? units : []).forEach((unit, slot) => {
            if (!unit) return;
            const state = ensureUnitStateShape(unit);
            const ended = [];
            const before = state.statuses.length;
            state.statuses = state.statuses.filter((status) => {
                const casterParent = status?.metadata?.endsWithCasterStatusId;
                const ownerParent = status?.metadata?.endsWithOwnerStatusId;
                const placedParent = status?.metadata?.endsWithPlacedStatusId;
                if (!casterParent && !ownerParent && !placedParent) return true;
                const hasParent = (holder, parentId, placedBy) => Boolean(holder) && holder.alive !== false &&
                    ensureUnitStateShape(holder).statuses.some((entry) => entry !== status && entry?.id === parentId &&
                        isStatusActiveForMetadata(entry, holder) &&
                        (!placedBy || !entry.sourceUsername ||
                            (entry.sourceUsername === placedBy.username && entry.sourceSlot === placedBy.slot)));
                let keep = true;
                if (typeof casterParent === 'string' && casterParent) {
                    const caster = status.sourceUsername && Number.isInteger(status.sourceSlot)
                        ? match.board?.[status.sourceUsername]?.[status.sourceSlot] : null;
                    keep = hasParent(caster, casterParent,
                        caster ? { username: status.sourceUsername, slot: status.sourceSlot } : null);
                }
                if (keep && typeof ownerParent === 'string' && ownerParent) keep = hasParent(unit, ownerParent, null);
                if (keep && typeof placedParent === 'string' && placedParent) {
                    // Whoever carries it: the user still has this status in play on someone.
                    const placedBy = status.sourceUsername && Number.isInteger(status.sourceSlot)
                        ? { username: status.sourceUsername, slot: status.sourceSlot } : { username, slot };
                    keep = Object.values(match.board || {}).some((team) => (Array.isArray(team) ? team : [])
                        .some((holder) => hasParent(holder, placedParent, placedBy)));
                }
                if (!keep && hasRules(status)) ended.push(status);
                return keep;
            });
            ended.forEach((status) => ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot, status,
                info: { reason: 'parentEnded' } }));
            if (state.statuses.length !== before) refreshDerivedStatusTooltips(state);
        });
    });
};

const syncLinkedStatuses = (match) => {
    endDependentStatuses(match);
    Object.entries(match?.board || {}).forEach(([username, units]) => {
        (Array.isArray(units) ? units : []).forEach((unit, slot) => {
            if (!unit) return;
            const state = ensureUnitStateShape(unit);
            state.statuses = state.statuses.filter((status) => {
                const linkedStatusId = status?.metadata?.linkedTargetStatusId;
                const linkedKey = status?.metadata?.linkedTargetKey;
                if (!linkedStatusId || !linkedKey) return true;
                const separator = linkedKey.lastIndexOf(':');
                const targetUsername = linkedKey.slice(0, separator);
                const targetSlot = Number(linkedKey.slice(separator + 1));
                const targetUnit = match.board?.[targetUsername]?.[targetSlot];
                const ownerStunned = Boolean(getStatusMetadataTotals(state).cannotUseSkills) ||
                    (Boolean(status.metadata?.endsOnAnySourceStun) && isUnitStunned(state, unit));
                if (ownerStunned && targetUnit) {
                    const targetState = ensureUnitStateShape(targetUnit);
                    targetState.statuses = targetState.statuses.filter((entry) =>
                        !(entry?.id === linkedStatusId && entry.sourceUsername === username && entry.sourceSlot === slot)
                    );
                }
                return !ownerStunned && targetUnit?.alive !== false &&
                    (targetUnit?.state?.statuses || []).some((entry) =>
                        entry?.id === linkedStatusId && (Number(entry.remainingTurns) || 0) > 0 &&
                        entry.sourceUsername === username && entry.sourceSlot === slot
                    );
            });
        });
    });
};

// An event-driven quest (awakening.progressGoal): progress starts at startingProgress (0 by default).
const getQuestStartingProgress = (awakening) => {
    const goal = Math.max(0, Number(awakening?.progressGoal) || 0);
    return Math.max(0, Math.min(goal, Number(awakening?.startingProgress) || 0));
};

// awakening.progressEvents: [{ when, if?, amount?, perEventAmount?, limit? }]. Each is one Character
// Rule on the passive that adds to the quest ("when this character counters a skill: +1").
const getPassiveRules = (passive) => {
    const rules = Array.isArray(passive?.rules) ? passive.rules : [];
    const events = Number(passive?.awakening?.progressGoal) > 0 && Array.isArray(passive.awakening.progressEvents)
        ? passive.awakening.progressEvents.filter((entry) => entry && entry.when && typeof entry.when.event === 'string')
        : [];
    return [...rules, ...events.map((entry) => ({
        when: entry.when,
        ...(Array.isArray(entry.if) && entry.if.length ? { if: entry.if } : {}),
        ...(entry.limit && typeof entry.limit === 'object' ? { limit: entry.limit } : {}),
        do: [{ type: 'quest_progress', amount: entry.amount ?? 1, ...(entry.perEventAmount ? { perEventAmount: true } : {}) }],
    }))];
};

const buildInitialBoard = (players = [], characters = defaultCharacters) => {
    const board = {};
    players.forEach((player) => {
        const team = Array.isArray(player.team) ? player.team : [];
        const alliedHealthBonuses = team.map((rosterIndex) =>
            characters?.[rosterIndex]?.passive?.alliedCharacterTagMaxHealthBonus
        ).filter((bonus) => bonus && typeof bonus.tag === 'string' && Number(bonus.amount) > 0);
        board[player.username] = team.map((rosterIndex, slot) => {
            const character = Array.isArray(characters) ? characters[rosterIndex] : null;
            const hpCap = getCharacterMaxHealth(character) + alliedHealthBonuses.reduce((total, bonus) =>
                total + (Array.isArray(character?.tags) && character.tags.includes(bonus.tag)
                    ? Math.max(0, Number(bonus.amount) || 0) : 0), 0);
            const passive = character?.passive;
            const passiveStatus = passive?.name
                ? {
                      statusId: `${character?.characterId || character?.id || ''}_${passive.name}`
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '_')
                          .replace(/^_+|_+$/g, ''),
                      duration: 99,
                      metadata: {
                          passive: true,
                          permanent: true,
                          cannotBeCleansed: true,
                          sourceSkillName: passive.name,
                          statusIcon: passive.icon || '',
                          tooltipText: passive.stackTooltipTextTemplate
                              ? renderTooltipTemplate(passive.stackTooltipTextTemplate, passive)
                              : passive.awakening?.progressTooltipTextTemplate
                              ? renderTooltipTemplate(passive.awakening.progressTooltipTextTemplate,
                                  { awakeningSkillUses: 0, awakeningTeamStuns: 0,
                                      awakeningProgress: getQuestStartingProgress(passive.awakening) })
                              : (passive.description || '').trim(),
                          physicalDamageBonusWhileHelpful:
                              Math.max(0, Number(passive.physicalDamageBonusWhileHelpful) || 0),
                          onFirstHpAtMost: passive.onFirstHpAtMost || null,
                          sacrificeFirstLethalAllyAttack:
                              Boolean(passive.sacrificeFirstLethalAllyAttack),
                          nextSkillDamageBonusOnStun: passive.nextSkillDamageBonusOnStun
                              ? { ...passive.nextSkillDamageBonusOnStun,
                                  skillName: (character?.skills || []).find((skill) =>
                                      skill?.id === passive.nextSkillDamageBonusOnStun.skillId)?.name || '' }
                              : null,
                          onOwnerKillSourceSkillIdsAny: passive.onOwnerKillSourceSkillIdsAny || null,
                          onOwnerKillTargetRelation: passive.onOwnerKillTargetRelation || null,
                          onOwnerKillGrantSkillUse: passive.onOwnerKillGrantSkillUse || null,
                          onOwnerKillApplyStatusToSelf: passive.onOwnerKillApplyStatusToSelf || null,
                          destructibleDefenseBonusGranted:
                              Math.max(0, Number(passive.destructibleDefenseBonusGranted) || 0),
                          physicalDamageBonusAgainstTargetStatus:
                              passive.physicalDamageBonusAgainstTargetStatus || null,
                          allyFollowupDamageMark:
                              passive.allyFollowupDamageMark || null,
                          healingBlockOnStun: passive.healingBlockOnStun || null,
                          recordEnemyStunners: passive.recordEnemyStunners || null,
                          piercingDamageOnStun: Math.max(0, Number(passive.piercingDamageOnStun) || 0),
                          lifestealPercent: Math.max(0, Number(passive.lifestealPercent) || 0),
                          piercingDamageOnStunSkillIds: Array.isArray(passive.piercingDamageOnStunSkillIds)
                              ? passive.piercingDamageOnStunSkillIds : [],
                          damageTakenInTurn: passive.damageTakenInTurn || null,
                          firstEnemyDamagingSkillReductionFlat:
                              Math.max(0, Number(passive.firstEnemyDamagingSkillReductionFlat) || 0),
                          onEnemyIncreasedCostSkillApplyStatusToSelf:
                              passive.onEnemyIncreasedCostSkillApplyStatusToSelf || null,
                          onOwnerDeathGainTeamChakra: passive.onOwnerDeathGainTeamChakra || null,
                          bonusAgainstNonDamagingSkillUser:
                              Math.max(0, Number(passive.bonusAgainstNonDamagingSkillUser) || 0),
                          onEnemySkillTargetedDamageToSourceAmount:
                              Math.max(0, Number(passive.onEnemySkillTargetedDamageToSourceAmount) || 0),
                          onEnemySkillTargetedDamageToSourceSkillClasses:
                              Array.isArray(passive.onEnemySkillTargetedDamageToSourceSkillClasses)
                                  ? passive.onEnemySkillTargetedDamageToSourceSkillClasses : [],
                          onEnemySkillTargetedDamagingOnly:
                              Boolean(passive.onEnemySkillTargetedDamagingOnly),
                          immuneToChakraRemovalAndStealing:
                              Boolean(passive.immuneToChakraRemovalAndStealing),
                          revealInvisibleSkills: Boolean(passive.revealInvisibleSkills),
                          unpierceableDamageReductionFlat:
                              Math.max(0, Number(passive.unpierceableDamageReductionFlat) || 0),
                          onDamageStackMetadataKey: passive.onDamageStackMetadataKey || null,
                          onDamageStackAmount: Math.max(0, Number(passive.onDamageStackAmount) || 0),
                          onUndamagedTurnStackMetadataKey: passive.onUndamagedTurnStackMetadataKey || null,
                          onUndamagedTurnStackAmount: Math.max(0, Number(passive.onUndamagedTurnStackAmount) || 0),
                          stackCapsByKey: passive.stackCapsByKey && typeof passive.stackCapsByKey === 'object'
                              ? passive.stackCapsByKey : null,
                          growPerTurn: Array.isArray(passive.growPerTurn) ? passive.growPerTurn : [],
                          onEnemyDeathDelayedDamage: passive.onEnemyDeathDelayedDamage || null,
                          onEnemyDeathHealSelfAmount: Math.max(0, Number(passive.onEnemyDeathHealSelfAmount) || 0),
                          healBonusWhenTargetHpAtMost: passive.healBonusWhenTargetHpAtMost || null,
                          damageBonusPerDeadAlly: passive.damageBonusPerDeadAlly || null,
                          ...(passive.damageBonusPerDeadAlly ? { deadAllyDamageBonus: 0 } : {}),
                          ...(typeof passive.stackMetadataKey === 'string' && passive.stackMetadataKey ? {
                              [passive.stackMetadataKey]: Math.max(0, Number(passive[passive.stackMetadataKey]) || 0),
                          } : {}),
                          ...(passive.onDamageStackMetadataKey ? {
                              [passive.onDamageStackMetadataKey]:
                                  Math.max(0, Number(passive[passive.onDamageStackMetadataKey]) || 0),
                          } : {}),
                          tooltipTextTemplate: passive.stackTooltipTextTemplate ||
                              passive.awakening?.progressTooltipTextTemplate || null,
                          awakening: passive.awakening || null,
                          ...(Number(passive.awakening?.afterOwnerSkillUses) > 0
                              ? { awakeningSkillUses: 0 } : {}),
                          ...(Number(passive.awakening?.afterTeamStuns) > 0
                              ? { awakeningTeamStuns: 0 } : {}),
                          ...(Number(passive.awakening?.progressGoal) > 0
                              ? { awakeningProgress: getQuestStartingProgress(passive.awakening) } : {}),
                          // Character Rules: the passive's rules (plus the quest's progress events, as
                          // rules), and its counters at their start values.
                          ...(getPassiveRules(passive).length ? { rules: getPassiveRules(passive) } : {}),
                          ...(passive.counters && typeof passive.counters === 'object' ? passive.counters : {}),
                      },
                  }
                : null;
            const startStatuses = [
                ...(passiveStatus ? [passiveStatus] : []),
                ...(Array.isArray(character?.startStatuses) ? character.startStatuses : []),
            ];
            return {
                slot,
                rosterIndex,
                alive: true,
                hp: getCharacterStartingHealth(character, hpCap),
                hpCap,
                state: {
                    statuses: startStatuses
                        .map((status) => {
                            if (!status || typeof status !== 'object') return null;
                            const statusId =
                                typeof status.statusId === 'string' && status.statusId
                                    ? status.statusId
                                    : typeof status.id === 'string' && status.id
                                    ? status.id
                                    : '';
                            if (!statusId) return null;
                            const duration = Number.isFinite(status.duration)
                                ? status.duration
                                : Number(status.remainingTurns) || 0;
                            return {
                                id: statusId,
                                remainingTurns: Math.max(0, Number(duration) || 0),
                                sourceSkillId:
                                    typeof status.sourceSkillId === 'string' && status.sourceSkillId
                                        ? status.sourceSkillId
                                        : null,
                                sourceUsername:
                                    typeof status.sourceUsername === 'string' && status.sourceUsername
                                        ? status.sourceUsername
                                        : null,
                                sourceSlot: Number.isInteger(status.sourceSlot) ? status.sourceSlot : null,
                                metadata:
                                    status.metadata && typeof status.metadata === 'object'
                                        ? (() => {
                                              const created = { ...status.metadata };
                                              const randomizeConfig =
                                                  created?.randomizeMetadataKeyFromOptions &&
                                                  typeof created.randomizeMetadataKeyFromOptions === 'object'
                                                      ? created.randomizeMetadataKeyFromOptions
                                                      : null;
                                              if (randomizeConfig) {
                                                  const metadataKey =
                                                      typeof randomizeConfig.metadataKey === 'string' &&
                                                      randomizeConfig.metadataKey
                                                          ? randomizeConfig.metadataKey
                                                          : '';
                                                  const options = Array.isArray(randomizeConfig.options)
                                                      ? randomizeConfig.options
                                                      : Array.isArray(randomizeConfig.values)
                                                      ? randomizeConfig.values
                                                      : [];
                                                  if (metadataKey && options.length > 0) {
                                                      const currentValue = created?.[metadataKey];
                                                      const pool = options.filter(
                                                          (entry) =>
                                                              !Boolean(randomizeConfig.excludeCurrentValue) ||
                                                              entry !== currentValue
                                                      );
                                                      const chosenValue =
                                                          pool[Math.floor(Math.random() * pool.length)] ??
                                                          currentValue ??
                                                          options[0];
                                                      created[metadataKey] = chosenValue;
                                                  }
                                              }
                                              return created;
                                          })()
                                        : {},
                                fresh: Boolean(status.fresh),
                            };
                        })
                        .filter(Boolean),
                    cooldowns: Object.fromEntries(
                        (Array.isArray(character?.skills) ? character.skills : [])
                            .filter((skill) => typeof skill?.id === 'string' && skill.id &&
                                Number.isInteger(skill.startingCooldown) && skill.startingCooldown > 0)
                            .map((skill) => [skill.id, skill.startingCooldown])
                    ),
                    skillUses: {},
                },
            };
        });
    });
    Object.entries(board).forEach(([username, units]) => {
        units.forEach((unit, slot) => {
            const passive = characters?.[unit.rosterIndex]?.passive;
            // "Opposite" is the enemy in the same slot, which sits across from this unit on screen.
            const opposite = Boolean(passive?.startApplyStatusToOppositeEnemy?.statusId);
            const config = opposite ? passive.startApplyStatusToOppositeEnemy : passive?.startApplyStatusToRandomEnemy;
            if (!config?.statusId) return;
            const enemyBoards = Object.entries(board)
                .filter(([enemyUsername]) => enemyUsername !== username)
                .map(([, enemyUnits]) => enemyUnits);
            const enemy = opposite
                ? enemyBoards.map((enemyUnits) => enemyUnits[slot]).find(Boolean)
                : pickRandomEntry(enemyBoards.flat());
            if (!enemy) return;
            applyStatus({
                targetState: enemy.state,
                statusId: config.statusId,
                duration: config.duration,
                sourceSkillId: null,
                sourceUsername: username,
                sourceSlot: slot,
                metadata: markFromPassive(config.metadata),
                fresh: false,
            });
        });
    });
    // startDamageAllEnemies (Zōri & Waraji's Forced Entry): damage every enemy before turn 1.
    Object.entries(board).forEach(([username, units]) => {
        units.forEach((unit, slot) => {
            const config = characters?.[unit.rosterIndex]?.passive?.startDamageAllEnemies;
            const amount = Math.max(0, Number(config?.amount) || 0);
            if (!amount) return;
            Object.entries(board)
                .filter(([enemyUsername]) => enemyUsername !== username)
                .forEach(([enemyUsername, enemyUnits]) => enemyUnits.forEach((enemy) => {
                    applyDamageToUnit(enemy, amount, {
                        sourceUsername: username, sourceSlot: slot, targetUsername: enemyUsername,
                        skillClasses: Array.isArray(config.classes) ? config.classes : [],
                    });
                }));
        });
    });
    // Awakenings that trigger when a specific ally is on the team are granted before turn 1.
    Object.entries(board).forEach(([username, units]) => {
        const teamCharacterIds = units.map((unit) => {
            const character = characters?.[unit.rosterIndex];
            return character?.characterId || character?.id || null;
        });
        units.forEach((unit, slot) => {
            const awakening = characters?.[unit.rosterIndex]?.passive?.awakening;
            // allyCharacterIdsProgress (Team 7): each other listed ally on the team counts as one
            // skill already used toward afterOwnerSkillUses.
            const progressIds = awakening?.allyCharacterIdsProgress;
            if (Array.isArray(progressIds) && progressIds.length > 0) {
                const bonus = teamCharacterIds.filter((id, allySlot) =>
                    allySlot !== slot && id && progressIds.includes(id)).length;
                const passiveStatus = unit.state.statuses.find((status) =>
                    status?.metadata?.passive === true && status?.metadata?.awakening?.statusId);
                if (passiveStatus && bonus > 0) {
                    passiveStatus.metadata.awakeningBonusProgress = bonus;
                    const required = Math.max(0, Number(awakening.afterOwnerSkillUses) || 0);
                    passiveStatus.metadata.awakeningSkillUses = Math.min(bonus, required || bonus);
                    if (typeof passiveStatus.metadata.tooltipTextTemplate === 'string' &&
                        passiveStatus.metadata.tooltipTextTemplate) {
                        passiveStatus.metadata.tooltipText = renderTooltipTemplate(
                            passiveStatus.metadata.tooltipTextTemplate, passiveStatus.metadata);
                    }
                    if (required > 0 && bonus >= required) {
                        grantPassiveAwakening({ state: unit.state, passive: passiveStatus, username, slot, match: { board } });
                    }
                }
            }
            const allyIds = awakening?.allyCharacterIdsAny;
            if (!Array.isArray(allyIds) || allyIds.length === 0) return;
            const allyPresent = teamCharacterIds.some((id, allySlot) =>
                allySlot !== slot && id && allyIds.includes(id));
            if (!allyPresent) return;
            const passiveStatus = unit.state.statuses.find((status) =>
                status?.metadata?.passive === true && status?.metadata?.awakening?.statusId);
            if (passiveStatus) {
                grantPassiveAwakening({ state: unit.state, passive: passiveStatus, username, slot, match: { board } });
            }
        });
    });
    // Character Rules: "when the match starts".
    ruleRunner().fireBoard({ match: { board }, event: 'matchStart' });
    return board;
};

const getSkillTargetType = (characters, rosterIndex, skillIndex) => {
    const character = Array.isArray(characters) ? characters[rosterIndex] : null;
    const skill = character?.skills?.[skillIndex];
    return skill?.target || null;
};

const buildSkillReplacementMap = (actorState) => {
    const map = {};
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const byRemaining = status?.metadata?.skillReplacementsByRemainingTurns;
        const replacementsFromRemaining =
            byRemaining && typeof byRemaining === 'object'
                ? byRemaining[String(remaining)] || byRemaining[remaining]
                : null;
        const replacements =
            replacementsFromRemaining && typeof replacementsFromRemaining === 'object'
                ? replacementsFromRemaining
                : status?.metadata?.skillReplacements;
        if (replacements && typeof replacements === 'object') {
            Object.entries(replacements).forEach(([fromId, toId]) => {
                if (!fromId || !toId) return;
                map[fromId] = toId;
            });
        }
        if (status?.metadata?.tentenWeaponUpgradeCycle) {
            const stacks = Math.max(1, Number(status.stacks) || 1);
            const cycle = stacks % 3;
            if (cycle === 1) {
                map['tenten-s-kunai-grenade'] = 'tenten-s-heavenly-chain-disaster';
                map['tenten-s-chain-spin'] = 'tenten-s-iron-protection-wall';
            } else if (cycle === 2) {
                map['tenten-s-kunai-grenade'] = 'tenten-s-bashousen-coil-of-wind';
                map['tenten-s-chain-spin'] = 'tenten-s-bashousen-coil-of-fire';
            }
        }
        if (status?.metadata?.gaiGateProgression) {
            const stacks = Math.max(1, Number(status.stacks) || 1);
            if (stacks >= 7) {
                map['maito-gai-s-fiery-kick'] = 'maito-gai-s-daytime-tiger';
            } else if (stacks >= 6) {
                map['maito-gai-s-fiery-kick'] = 'maito-gai-s-morning-peacock';
            }
        }
        if (status?.metadata?.deidaraClayMoldToggle) {
            const stacks = Math.max(1, Number(status.stacks) || 1);
            if (stacks % 2 === 1) {
                map['deidara-c1-birds'] = 'deidara-c2-dragon';
                map['deidara-c1-centipede'] = 'deidara-c3-statue';
            }
        }
    });
    return map;
};

const formatDebugIdentifier = (value) => {
    if (typeof value !== 'string' || !value.trim()) return '';
    return value
        .trim()
        .split('-')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
};

const setLastDamageDebug = (targetState, amount, context = {}) => {
    if (!targetState) return;
    const numericAmount = Math.max(0, Number(amount) || 0);
    if (numericAmount <= 0) return;
    const sourceLabel =
        (typeof context?.damageDebugLabel === 'string' && context.damageDebugLabel.trim()) ||
        formatDebugIdentifier(context?.sourceSkillId) ||
        (typeof context?.sourceUsername === 'string' && context.sourceUsername.trim()) ||
        'Unknown';
    const reasonLabel =
        typeof context?.damageDebugReason === 'string' && context.damageDebugReason.trim()
            ? ` (${context.damageDebugReason.trim()})`
            : '';
    targetState.lastDamageDebugText = `${numericAmount} from ${sourceLabel}${reasonLabel}`;
};

const resolveEffectiveSkill = ({ characters, rosterIndex, skillIndex, actorState }) => {
    const character = Array.isArray(characters) ? characters[rosterIndex] : null;
    const baseSkill = character?.skills?.[skillIndex] || null;
    if (!baseSkill) return null;
    const replacementMap = buildSkillReplacementMap(actorState);
    let resolvedSkill = baseSkill;
    const visited = new Set();
    while (resolvedSkill?.id && replacementMap[resolvedSkill.id] && !visited.has(resolvedSkill.id)) {
        visited.add(resolvedSkill.id);
        const replacementId = replacementMap[resolvedSkill.id];
        let replacementSkill =
            (Array.isArray(character?.skills) ? character.skills : []).find((skill) => skill?.id === replacementId) ||
            null;
        if (!replacementSkill && Array.isArray(characters)) {
            // Not one of this character's own skills — fall back to a global lookup so a
            // dynamically "copied" enemy skill (e.g. Sharingan Counter) can be resolved too.
            for (const otherCharacter of characters) {
                const found = (Array.isArray(otherCharacter?.skills) ? otherCharacter.skills : []).find(
                    (skill) => skill?.id === replacementId
                );
                if (found) {
                    replacementSkill = found;
                    break;
                }
            }
        }
        if (!replacementSkill) {
            break;
        }
        resolvedSkill = replacementSkill;
    }
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    let effectiveSkill = resolvedSkill;
    for (const status of statuses) {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) continue;
        const targetOverrides = status?.metadata?.skillTargetOverrides;
        const targetOverride = targetOverrides && typeof targetOverrides === 'object' &&
            typeof targetOverrides[resolvedSkill?.id] === 'string'
            ? targetOverrides[resolvedSkill.id].trim() : '';
        if (targetOverride) {
            effectiveSkill = { ...effectiveSkill, target: targetOverride };
        }
        const cooldownOverrides = status?.metadata?.skillCooldownOverridesBySkillId;
        const cooldownOverride = cooldownOverrides?.[resolvedSkill?.id];
        if (Number.isFinite(cooldownOverride) && cooldownOverride >= 0) {
            effectiveSkill = { ...effectiveSkill, cooldown: cooldownOverride };
        }
        const uncounterable = status?.metadata?.uncounterableSkillIds;
        const unreflectable = status?.metadata?.unreflectableSkillIds;
        if (Array.isArray(uncounterable) && uncounterable.includes(resolvedSkill?.id)) {
            effectiveSkill = { ...effectiveSkill, cannotBeCountered: true };
        }
        if (Array.isArray(unreflectable) && unreflectable.includes(resolvedSkill?.id)) {
            effectiveSkill = { ...effectiveSkill, cannotBeReflected: true,
                ignoreDamageReflection: true };
        }
    }
    return effectiveSkill || baseSkill;
};

// Bodyguards (Zōri & Waraji): while a living unit carries this flag, enemy skills that
// target all enemies hit only the units carrying it. Returns their slots, or null when none do.
const getAreaSkillGuardSlots = (units = []) => {
    const slots = (Array.isArray(units) ? units : []).flatMap((unit, slot) =>
        unit && unit.alive !== false && !isUnitBanished(unit) &&
        (Array.isArray(unit.state?.statuses) ? unit.state.statuses : []).some((status) =>
            (Number(status?.remainingTurns) || 0) > 0 &&
            Boolean(status?.metadata?.redirectEnemyAreaSkillsToSelf))
            ? [slot] : []);
    return slots.length > 0 ? new Set(slots) : null;
};

const isStatusActiveForMetadata = (status, ownerUnit = null) => {
    const remaining = Number(status?.remainingTurns) || 0;
    if (remaining <= 0) return false;
    const metadata = status?.metadata || {};
    if (metadata.activeOnlyWithDestructibleDefense && !(Number(metadata.destructibleDefensePoints) > 0)) {
        return false;
    }
    // Works only while its holder has any destructible defense, from any status.
    if (ownerUnit && metadata.activeOnlyWhileOwnerHasDestructibleDefense && !(sumDestructibleDefense(ownerUnit) > 0)) {
        return false;
    }
    if (ownerUnit) {
        const currentHp = Math.max(0, Number(ownerUnit?.hp) || 0);
        const hpAtLeast = Number(metadata?.activeWhileOwnerCurrentHpAtLeast);
        if (Number.isFinite(hpAtLeast) && currentHp < hpAtLeast) {
            return false;
        }
        const hpAtMost = Number(metadata?.activeWhileOwnerCurrentHpAtMost);
        if (Number.isFinite(hpAtMost) && currentHp > hpAtMost) {
            return false;
        }
    }
    return true;
};

// Extra execute threshold a unit carries against hits from one specific caster.
const getExecuteThresholdBonusForSource = (unit, sourceUsername, sourceSlot) =>
    (ensureUnitStateShape(unit).statuses || []).reduce((sum, status) =>
        isStatusActiveForMetadata(status, unit) && status.sourceUsername === sourceUsername &&
        status.sourceSlot === sourceSlot
            ? sum + Math.max(0, Number(status?.metadata?.executeThresholdBonusForSource) || 0)
            : sum, 0);

const isUnitBanished = (unit) => {
    if (!unit || typeof unit !== 'object') return false;
    const state = ensureUnitStateShape(unit);
    return (Array.isArray(state?.statuses) ? state.statuses : []).some((status) => {
        if (!isStatusActiveForMetadata(status, unit)) return false;
        return Boolean(status?.metadata?.banished);
    });
};

const getStatusMetadataTotals = (actorState, ownerUnit = null) => {
    const totals = {
        damageReductionFlat: 0,
        damageReductionPercent: 0,
        unpierceableDamageReductionFlat: 0,
        unpierceableDamageReductionPercent: 0,
        physicalDamageReductionFlat: 0,
        chakraDamageReductionFlat: 0,
        unpierceablePhysicalDamageReductionFlat: 0,
        unpierceableChakraDamageReductionFlat: 0,
        damageTakenBonusFlat: 0,
        nonAfflictionDamageTakenBonusFlat: 0,
        damageTakenMultiplier: 1,
        healReceivedMultiplier: 1,
        healReceivedBonusFlat: 0,
        minimumHp: 0,
        randomCostReduction: 0,
        randomCostIncrease: 0,
        taijutsuCostReduction: 0,
        ninjutsuCostReduction: 0,
        bloodlineCostReduction: 0,
        genjutsuCostReduction: 0,
        taijutsuCostIncrease: 0,
        ninjutsuCostIncrease: 0,
        bloodlineCostIncrease: 0,
        genjutsuCostIncrease: 0,
        cannotUseSkills: false,
        stunImmune: false,
        damageBonusFlat: 0,
        nonAfflictionDamageBonusFlat: 0,
        damageDebuffFlat: 0,
        nonAfflictionDamageDebuffFlat: 0,
        invulnerable: false,
    };
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    statuses.forEach((status) => {
        if (!isStatusActiveForMetadata(status, ownerUnit)) return;
        const metadata = status?.metadata || {};
        let statusHealReceivedMultiplier = 1;
        totals.damageReductionFlat += Number(metadata.damageReductionFlat) || 0;
        totals.unpierceableDamageReductionFlat += Number(metadata.unpierceableDamageReductionFlat) || 0;
        totals.damageReductionPercent += Math.max(0, Number(metadata.damageReductionPercent) || 0);
        totals.unpierceableDamageReductionPercent += Math.max(
            0,
            Number(metadata.unpierceableDamageReductionPercent) || 0
        );
        totals.physicalDamageReductionFlat += Number(metadata.physicalDamageReductionFlat) || 0;
        totals.chakraDamageReductionFlat += Number(metadata.chakraDamageReductionFlat) || 0;
        totals.unpierceablePhysicalDamageReductionFlat += Number(metadata.unpierceablePhysicalDamageReductionFlat) || 0;
        totals.unpierceableChakraDamageReductionFlat += Number(metadata.unpierceableChakraDamageReductionFlat) || 0;
        totals.damageTakenBonusFlat += Number(metadata.damageTakenBonusFlat) || 0;
        totals.nonAfflictionDamageTakenBonusFlat += Number(metadata.nonAfflictionDamageTakenBonusFlat) || 0;
        if (Number.isFinite(metadata.damageTakenMultiplier)) {
            totals.damageTakenMultiplier *= Math.max(0, Number(metadata.damageTakenMultiplier));
        }
        if (Number.isFinite(metadata.healReceivedMultiplier)) {
            statusHealReceivedMultiplier = Math.max(0, Number(metadata.healReceivedMultiplier));
        }
        totals.healReceivedBonusFlat += Math.max(0, Number(metadata.healReceivedBonusFlat) || 0);
        const healMultiplierAtMostThreshold = Number(
            metadata.healReceivedMultiplierWhenOwnerCurrentHpAtMostThreshold
        );
        const healMultiplierAtMostValue = Number(metadata.healReceivedMultiplierWhenOwnerCurrentHpAtMost);
        const healMultiplierAtLeastThreshold = Number(
            metadata.healReceivedMultiplierWhenOwnerCurrentHpAtLeastThreshold
        );
        const healMultiplierAtLeastValue = Number(metadata.healReceivedMultiplierWhenOwnerCurrentHpAtLeast);
        if (ownerUnit) {
            const currentHp = Math.max(0, Number(ownerUnit?.hp) || 0);
            if (Number.isFinite(healMultiplierAtMostThreshold) && Number.isFinite(healMultiplierAtMostValue)) {
                if (currentHp <= healMultiplierAtMostThreshold) {
                    statusHealReceivedMultiplier = Math.max(0, healMultiplierAtMostValue);
                }
            }
            if (Number.isFinite(healMultiplierAtLeastThreshold) && Number.isFinite(healMultiplierAtLeastValue)) {
                if (currentHp >= healMultiplierAtLeastThreshold) {
                    statusHealReceivedMultiplier = Math.max(0, healMultiplierAtLeastValue);
                }
            }
        }
        totals.healReceivedMultiplier *= statusHealReceivedMultiplier;
        totals.minimumHp = Math.max(totals.minimumHp, Math.max(0, Number(metadata.minimumHp) || 0),
            metadata.cannotDie ? 1 : 0);
        totals.randomCostReduction += Number(metadata.randomCostReduction) || 0;
        totals.randomCostIncrease += Number(metadata.randomCostIncrease) || 0;
        totals.taijutsuCostReduction += Number(metadata.taijutsuCostReduction) || 0;
        totals.ninjutsuCostReduction += Number(metadata.ninjutsuCostReduction) || 0;
        totals.bloodlineCostReduction += Number(metadata.bloodlineCostReduction) || 0;
        totals.genjutsuCostReduction += Number(metadata.genjutsuCostReduction) || 0;
        totals.taijutsuCostIncrease += Number(metadata.taijutsuCostIncrease) || 0;
        totals.ninjutsuCostIncrease += Number(metadata.ninjutsuCostIncrease) || 0;
        totals.bloodlineCostIncrease += Number(metadata.bloodlineCostIncrease) || 0;
        totals.genjutsuCostIncrease += Number(metadata.genjutsuCostIncrease) || 0;
        totals.damageBonusFlat += Number(metadata.damageBonusFlat) || 0;
        totals.nonAfflictionDamageBonusFlat += Number(metadata.nonAfflictionDamageBonusFlat) || 0;
        totals.damageDebuffFlat += Math.max(
            0,
            (Number(metadata.damageDebuffFlat) || 0) + (Number(metadata.DamageDebuff) || 0)
        );
        totals.nonAfflictionDamageDebuffFlat += Math.max(
            0,
            (Number(metadata.nonAfflictionDamageDebuffFlat) || 0) +
                (Number(metadata.NonAfflictionDamageDebuff) || 0)
        );
        if (metadata.cannotUseSkills) {
            totals.cannotUseSkills = true;
        }
        if (metadata.cannotUseNonStrategicSkills) {
            totals.cannotUseNonStrategicSkills = true;
        }
        if (metadata.addCrowStackOnHarmfulSkillUse) {
            totals.addCrowStackOnHarmfulSkillUse = true;
        }
        if (Number.isFinite(metadata.damageDebuffFlatPerCrowStack)) {
            const crowStacks = Math.max(0, Number(status?.stacks) || 1);
            totals.nonAfflictionDamageDebuffFlat += Math.max(
                0,
                Number(metadata.damageDebuffFlatPerCrowStack) * crowStacks
            );
        }
        if (metadata.stunImmune || metadata.cannotBeStunned) {
            totals.stunImmune = true;
        }
        if (metadata.invulnerable) {
            totals.invulnerable = true;
        }
        if (metadata.rainOrphansPassive) {
            totals.rainOrphansPassive = true;
        }
        if (Number.isFinite(metadata.invulnerabilityDurationReduction)) {
            totals.invulnerabilityDurationReduction = (totals.invulnerabilityDurationReduction || 0) + Number(metadata.invulnerabilityDurationReduction);
        }
        if (metadata.counterOnEnemySkillTargetingSelf) {
            totals.counterOnEnemySkillTargetingSelf = true;
        }
        if (Number.isFinite(metadata.counterDamagePiercing)) {
            totals.counterDamagePiercing = Number(metadata.counterDamagePiercing);
        }
        if (Number.isFinite(metadata.incrementShurikenDamagePerHit)) {
            totals.incrementShurikenDamagePerHit = Number(metadata.incrementShurikenDamagePerHit);
        }
    });
    return totals;
};

const getContextualMinimumHp = (targetState, ownerUnit, context = {}) => {
    const totals = getStatusMetadataTotals(targetState, ownerUnit);
    let minimumHp = Math.max(0, Number(totals.minimumHp) || 0);
    const isSelfSkillDamage =
        typeof context?.sourceSkillId === 'string' &&
        context.sourceSkillId &&
        context?.sourceUsername &&
        context?.targetUsername &&
        context.sourceUsername === context.targetUsername &&
        Number.isInteger(context?.sourceSlot) &&
        Number.isInteger(context?.targetSlot) &&
        context.sourceSlot === context.targetSlot;
    if (!isSelfSkillDamage) {
        return minimumHp;
    }
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    statuses.forEach((status) => {
        if (!isStatusActiveForMetadata(status, ownerUnit)) return;
        const scopedMinimumHp = Math.max(
            0,
            Number(status?.metadata?.minimumHpFromSelfSkillDamage) || 0
        );
        minimumHp = Math.max(minimumHp, scopedMinimumHp);
    });
    return minimumHp;
};

const isUnitStunned = (state, unit = null) => (Array.isArray(state?.statuses) ? state.statuses : []).some((status) => {
    if (!isStatusActiveForMetadata(status, unit)) return false;
    const metadata = status?.metadata || {};
    return status.id === 'stunned' || Boolean(metadata.cannotUseSkills) ||
        Boolean(metadata.cannotUseHarmfulSkills) || Boolean(metadata.cannotUseHelpfulSkills) ||
        Boolean(metadata.cannotUseNonMentalSkills) || Boolean(metadata.cannotUseNonStrategicSkills) ||
        (Array.isArray(metadata.cannotUseSkillClasses) && metadata.cannotUseSkillClasses.length > 0) ||
        (Array.isArray(metadata.cannotUseSkillIndices) && metadata.cannotUseSkillIndices.length > 0);
});

const getSkillCooldownRemaining = (actorState, skillId) => {
    if (!actorState || !skillId) return 0;
    const cooldowns =
        actorState.cooldowns && typeof actorState.cooldowns === 'object' ? actorState.cooldowns : {};
    return Math.max(0, Number(cooldowns[skillId]) || 0);
};

const getSkillUseCount = (actorState, skillId, skill = null) => {
    if (!actorState || (!skillId && !skill)) return 0;
    const skillUses =
        actorState.skillUses && typeof actorState.skillUses === 'object' ? actorState.skillUses : {};
    let total = Math.max(0, Number(skillUses[skillId]) || 0);
    const altId = skill?.baseSkillId || skill?.trackUsesForSkillId;
    if (altId && altId !== skillId) {
        const altCount = Math.max(0, Number(skillUses[altId]) || 0);
        if (altCount > total) total = altCount;
    }
    return total;
};

const getCharacterCooldownSkillIds = ({ characters, unit }) => {
    const rosterIndex = Number.isInteger(unit?.rosterIndex) ? Number(unit.rosterIndex) : null;
    const character = Number.isInteger(rosterIndex) && Array.isArray(characters) ? characters[rosterIndex] : null;
    if (!character) return [];
    const activeIndices = getCharacterActiveSkillIndices(character);
    return activeIndices
        .map((index) => character?.skills?.[index]?.id)
        .filter((skillId) => typeof skillId === 'string' && skillId);
};

const isActorUnableToUseSkills = (actorState) => getStatusMetadataTotals(actorState).cannotUseSkills;

const isUnitInvulnerable = (unit) => {
    if (!unit) return false;
    const state = ensureUnitStateShape(unit);
    if (hasStatusMetadataFlag(state, 'cannotBecomeInvulnerable')) return false;
    return getStatusMetadataTotals(state).invulnerable;
};

const skillHasAfflictionClass = (skillClasses = []) =>
    Array.isArray(skillClasses) &&
    skillClasses.some(
        (entry) => typeof entry === 'string' && entry.trim().toLowerCase() === 'affliction'
    );

const isUnitInvulnerableForSkill = (unit, skillClasses = [], { afflictionDamage = false } = {}) => {
    if (!unit) return false;
    const state = ensureUnitStateShape(unit);
    const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
    // Affliction bypasses standard invulnerability only when damage resolves, not when choosing a skill target.
    const afflictionSkill = afflictionDamage && skillHasAfflictionClass(skillClasses);
    const cannotBecomeInvulnerableActive = statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        return Boolean(status?.metadata?.cannotBecomeInvulnerable);
    });
    if (cannotBecomeInvulnerableActive) {
        return false;
    }
    for (const status of statuses) {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) continue;
        const metadata = status?.metadata || {};
        if (metadata.invulnerableToAllSkills || metadata.invulnerableToAffliction) return true;
        if (metadata.invulnerableToNonStrategicSkills && !hasSkillClass(skillClasses, 'strategic')) return true;
        if (metadata.invulnerable && !afflictionSkill) return true;
        if (metadata.invulnerableToNonAffliction && !skillHasAfflictionClass(skillClasses)) return true;
        if (
            Array.isArray(metadata.invulnerableToSkillClasses) &&
            metadata.invulnerableToSkillClasses.some((entry) => hasSkillClass(skillClasses, entry))
        ) {
            return true;
        }
    }
    return false;
};

// Sealed off ("Dark Void"): while it has a status with invulnerableToAllButSkillIds, other characters
// can't target or reach it with any skill except the listed ones, even skills that ignore
// invulnerability. Its own skills on itself are unaffected.
const isUnitSealedFromSkill = (unit, skillId, actorUnit = null) => {
    if (!unit || unit === actorUnit) return false;
    const statuses = Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [];
    return statuses.some((status) => {
        if ((Number(status?.remainingTurns) || 0) <= 0) return false;
        const allowed = status?.metadata?.invulnerableToAllButSkillIds;
        return Array.isArray(allowed) && !allowed.includes(skillId);
    });
};

// ignoreInvulnerabilityAtStacks: { statusId, metadataKey, value } ignores invulnerability only while
// the user has at least that many stacks (Kurama's Bijuu Dama at 2+ Calamity of the Nine-Tails).
const hasSkillInvulnerabilityStacks = (skill, actorUnit) => {
    const rule = skill?.ignoreInvulnerabilityAtStacks;
    if (!rule?.statusId || !rule?.metadataKey || !actorUnit) return false;
    const statuses = Array.isArray(actorUnit.state?.statuses) ? actorUnit.state.statuses : [];
    const status = statuses.find((entry) => entry?.id === rule.statusId && (Number(entry.remainingTurns) || 0) > 0);
    return (Number(status?.metadata?.[rule.metadataKey]) || 0) >= Math.max(1, Number(rule.value) || 1);
};

const doesSkillIgnoreInvulnerability = (skill, actorUnit = null) => {
    if (!skill) return false;
    if (Boolean(skill.ignoreInvulnerability)) return true;
    if (hasSkillInvulnerabilityStacks(skill, actorUnit)) return true;
    if (Array.isArray(skill.effects)) {
        return skill.effects.some(
            (effect) =>
                Boolean(effect?.ignoreInvulnerability) ||
                Boolean(effect?.metadata?.ignoreInvulnerability)
        );
    }
    return false;
};

const canActorIgnoreEnemyInvulnerability = (actorUnit, actorSkillId = null) => {
    if (!actorUnit) return false;
    const actorState = ensureUnitStateShape(actorUnit);
    if (hasStatusMetadataFlag(actorState, 'ignoreEnemyInvulnerability')) return true;
    const skillId = typeof actorSkillId === 'string' ? actorSkillId.trim() : '';
    if (!skillId) return false;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        const allowedSkillIds = Array.isArray(status?.metadata?.ignoreInvulnerabilityForSkillIds)
            ? status.metadata.ignoreInvulnerabilityForSkillIds
                  .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
                  .filter(Boolean)
            : [];
        return allowedSkillIds.includes(skillId);
    });
};

const canActorIgnoreTargetInvulnerabilityBySourceMark = ({ actorCharacterId, actorSkillId = null, targetUnit }) => {
    if ((!actorCharacterId && !actorSkillId) || !targetUnit) return false;
    const state = ensureUnitStateShape(targetUnit);
    const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
    return statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        const allowedSkillIds = Array.isArray(status?.metadata?.ignoreInvulnerabilityFromSourceSkillIdsAny)
            ? status.metadata.ignoreInvulnerabilityFromSourceSkillIdsAny
                  .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
                  .filter(Boolean)
            : [];
        if (allowedSkillIds.length > 0) {
            return Boolean(actorSkillId) && allowedSkillIds.includes(actorSkillId);
        }
        return status?.metadata?.ignoreInvulnerabilityFromSourceCharacterId === actorCharacterId;
    });
};

const canActorTargetUnit = ({ actorState, targetUsername, targetSlot }) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    for (const status of statuses) {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) continue;
        const blockedUsername = status?.metadata?.cannotTargetAlliesOfUsername;
        if (!blockedUsername || blockedUsername !== targetUsername) continue;
        const allowedSlot = Number.isInteger(status?.metadata?.allowedTargetSlot)
            ? Number(status.metadata.allowedTargetSlot)
            : null;
        if (allowedSlot !== null && allowedSlot === targetSlot) {
            continue;
        }
        return false;
    }
    return true;
};

const isUnitInvulnerableToHelpfulSkills = (unit) => {
    if (!unit) return false;
    const state = ensureUnitStateShape(unit);
    const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
    return statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        return Boolean(status?.metadata?.invulnerableToHelpfulSkills);
    });
};

const doesEffectTargetHelpfulRecipient = ({ effect, recipient, actingUsername }) => {
    if (!effect || !recipient || !actingUsername) return false;
    if (recipient.username !== actingUsername) return false;
    const scope = typeof effect?.scope === 'string' ? effect.scope.trim().toLowerCase() : '';
    return scope === 'self' || scope === 'target' || scope === 'all-allies';
};

const doesEffectIgnoreHelpfulInvulnerability = (effect) =>
    Boolean(effect?.ignoreHelpfulInvulnerability) || Boolean(effect?.metadata?.ignoreHelpfulInvulnerability);

const filterHelpfulImmuneRecipients = ({ effect, recipients, actingUsername }) =>
    (Array.isArray(recipients) ? recipients : []).filter((recipient) => {
        if (!recipient?.unit || recipient.unit.alive === false) return false;
        if (!doesEffectTargetHelpfulRecipient({ effect, recipient, actingUsername })) return true;
        if (doesEffectIgnoreHelpfulInvulnerability(effect)) return true;
        return !isUnitInvulnerableToHelpfulSkills(recipient.unit);
    });

const doesUnitSatisfySkillTargetCondition = (unit, skill, actorUsername = null, actorSlot = null, actorState = null) => {
    // Tower character augments may lift one skill's target condition (towerIgnoreTargetConditionSkillIds;
    // no character definition uses the key).
    if (skill?.id && (Array.isArray(actorState?.statuses) ? actorState.statuses : []).some((status) =>
        status?.metadata?.towerScroll && (Number(status.remainingTurns) || 0) > 0 &&
        Array.isArray(status.metadata.towerIgnoreTargetConditionSkillIds) &&
        status.metadata.towerIgnoreTargetConditionSkillIds.includes(skill.id))) return true;
    const condition = skill?.targetCondition;
    const state = ensureUnitStateShape(unit);
    if (condition?.statusId && !hasStatus(state, condition.statusId)) return false;
    if (condition?.statusId && condition?.statusFromActor &&
        !(state.statuses || []).some((status) =>
            status?.id === condition.statusId && (Number(status.remainingTurns) || 0) > 0 &&
            status.sourceUsername === actorUsername && status.sourceSlot === actorSlot)) return false;
    if (
        Array.isArray(condition?.statusIdsAny) &&
        condition.statusIdsAny.length > 0 &&
        !condition.statusIdsAny.some((statusId) => hasStatus(state, statusId))
    ) {
        return false;
    }
    if (condition?.missingStatusId && hasStatus(state, condition.missingStatusId)) return false;
    if (Array.isArray(condition?.missingStatusIdsAny) &&
        condition.missingStatusIdsAny.some((statusId) => hasStatus(state, statusId))) return false;
    // "This skill cannot be used on a target already affected by it": the target carries a
    // status this skill (or its base form) applied from the user's team.
    if (condition?.notAffectedByThisSkill && skill?.id) {
        const skillIds = [skill.id, skill.baseSkillId].filter(Boolean);
        if ((state.statuses || []).some((status) => (Number(status?.remainingTurns) || 0) > 0 &&
            skillIds.includes(status.sourceSkillId) &&
            (!actorUsername || status.sourceUsername === actorUsername))) return false;
    }
    return true;
};

const doesActorSatisfySkillCondition = (actorUnit, actorState, skill) => {
    const condition = skill?.actorCondition;
    const maxUses = Number(skill?.maxUses);
    const bonusUses = Math.max(0, Number(actorState?.bonusSkillUses?.[skill?.id]) || 0);
    if (Number.isFinite(maxUses) && maxUses >= 0 &&
        getSkillUseCount(actorState, skill?.id, skill) >= maxUses + bonusUses) {
        return false;
    }
    if (!condition || typeof condition !== 'object') return true;
    if (condition?.statusId && !hasStatus(actorState, condition.statusId)) return false;
    if (
        Array.isArray(condition?.statusIdsAny) &&
        condition.statusIdsAny.length > 0 &&
        !condition.statusIdsAny.some((statusId) => hasStatus(actorState, statusId))
    ) {
        return false;
    }
    if (condition?.missingStatusId && hasStatus(actorState, condition.missingStatusId)) return false;
    // e.g. Rasengan: { statusId, metadataKey: 'shadowClones', value: 2 } needs 2+ Shadow Clones.
    const metadataAtLeast = condition?.statusMetadataAtLeast;
    if (metadataAtLeast?.statusId && metadataAtLeast?.metadataKey) {
        const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
        const status = statuses.find((entry) =>
            entry?.id === metadataAtLeast.statusId && (Number(entry.remainingTurns) || 0) > 0);
        // Tower character augments may lower this requirement (towerConditionValueOverride,
        // keyed "statusId:metadataKey"); no character definition uses the key.
        const overrideKey = `${metadataAtLeast.statusId}:${metadataAtLeast.metadataKey}`;
        const override = statuses.find((entry) => entry?.metadata?.towerScroll &&
            Number.isFinite(Number(entry.metadata.towerConditionValueOverride?.[overrideKey])));
        const required = override ? Number(override.metadata.towerConditionValueOverride[overrideKey])
            : Math.max(0, Number(metadataAtLeast.value) || 0);
        if ((Number(status?.metadata?.[metadataAtLeast.metadataKey]) || 0) < required) return false;
    }
    const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
    const hpAtMost = Number(condition?.sourceCurrentHpAtMost);
    if (Number.isFinite(hpAtMost) && currentHp > hpAtMost) return false;
    const hpAtLeast = Number(condition?.sourceCurrentHpAtLeast);
    if (Number.isFinite(hpAtLeast) && currentHp < hpAtLeast) return false;
    if (condition?.sourceSkillUsesAtLeast && typeof condition.sourceSkillUsesAtLeast === 'object') {
        const skillId = condition.sourceSkillUsesAtLeast.skillId;
        const minValue = Math.max(0, Number(condition.sourceSkillUsesAtLeast.value) || 0);
        if (!skillId || getSkillUseCount(actorState, skillId) < minValue) return false;
    }
    if (condition?.sourceSkillUsesAtMost && typeof condition.sourceSkillUsesAtMost === 'object') {
        const skillId = condition.sourceSkillUsesAtMost.skillId;
        const maxValue = Math.max(0, Number(condition.sourceSkillUsesAtMost.value) || 0);
        if (!skillId || getSkillUseCount(actorState, skillId) > maxValue) return false;
    }
    return true;
};

// A skill that damages its chosen target (now, each turn, or through any damage effect type).
const DAMAGE_EFFECT_TYPES = ['damage', 'health_steal_damage', 'damage_per_dead_ally',
    'damage_per_lost_health_threshold', 'damage_stacking_consecutive'];
const skillDamagesItsTarget = (skill) => (Array.isArray(skill?.effects) ? skill.effects : []).some((effect) => {
    if ((effect?.scope || 'target') !== 'target') return false;
    if (DAMAGE_EFFECT_TYPES.includes(effect?.type)) return true;
    return effect?.type === 'apply_status' && (Number(effect?.metadata?.turnEndDamage) || 0) > 0;
});
// targetableByAllyDamagingSkills (Yashamaru's Explosive Purpose): the holder's allies may pick the
// holder as the target of their single-enemy skills that deal damage.
const isTargetableByAllyDamagingSkills = (unit) =>
    (Array.isArray(unit?.state?.statuses) ? unit.state.statuses : []).some((status) =>
        status?.metadata?.targetableByAllyDamagingSkills === true && isStatusActiveForMetadata(status, unit));

const computeTargetOptions = ({ match, actingUsername, actorSlot, skillIndex, characters }) => {
    const result = {
        targetType: null,
        mode: 'single',
        targets: [],
    };
    if (!match || !actingUsername) return result;

    const actorBoard = match.board?.[actingUsername] || [];
    const actorUnit = actorBoard[actorSlot];
    if (!actorUnit || actorUnit.alive === false || isUnitBanished(actorUnit)) return result;
    const actorState = ensureUnitStateShape(actorUnit);
    const actorCharacter =
        Number.isInteger(actorUnit?.rosterIndex) && Array.isArray(characters)
            ? characters[actorUnit.rosterIndex]
            : null;
    const actorCharacterId =
        (typeof actorCharacter?.id === 'string' && actorCharacter.id) ||
        (typeof actorCharacter?.characterId === 'string' && actorCharacter.characterId) ||
        null;
    const effectiveSkill = resolveEffectiveSkill({
        characters,
        rosterIndex: actorUnit.rosterIndex,
        skillIndex,
        actorState,
    });
    if (!doesActorSatisfySkillCondition(actorUnit, actorState, effectiveSkill)) {
        return result;
    }
    const bypassEnemyInvulnerability =
        canActorIgnoreEnemyInvulnerability(actorUnit, effectiveSkill?.id || null) ||
        doesSkillIgnoreInvulnerability(effectiveSkill, actorUnit);
    const targetType = effectiveSkill?.target || null;
    result.targetType = targetType;

    const opponentEntry = (match.players || []).find((p) => p.username !== actingUsername);
    const opponentUsername = opponentEntry?.username;
    const opponentBoard = opponentUsername ? match.board?.[opponentUsername] || [] : [];

    const aliveFilter = (unit) => unit && unit.alive !== false && !isUnitBanished(unit);
    const mapTargets = (
        username,
        units,
        { enemyTargeting = false, helpfulTargeting = false, skillClasses = [] } = {}
    ) =>
        units
            .map((unit, slot) => ({ unit, slot }))
            .filter(({ unit, slot }) => {
                if (!aliveFilter(unit)) return false;
                if (isUnitSealedFromSkill(unit, effectiveSkill?.id || null, actorUnit)) return false;
                if (
                    enemyTargeting &&
                    isUnitInvulnerableForSkill(unit, skillClasses) &&
                    !bypassEnemyInvulnerability &&
                    !canActorIgnoreTargetInvulnerabilityBySourceMark({
                        actorCharacterId,
                        actorSkillId: effectiveSkill?.id || null,
                        targetUnit: unit,
                    })
                ) {
                    return false;
                }
                if (helpfulTargeting && isUnitInvulnerableToHelpfulSkills(unit)) {
                    return false;
                }
                if (!canActorTargetUnit({ actorState, targetUsername: username, targetSlot: slot })) return false;
                if (!doesUnitSatisfySkillTargetCondition(
                    unit, effectiveSkill, actingUsername, actorSlot, actorState
                )) return false;
                return true;
            })
            .map(({ unit, slot }) => ({
                username,
                slot,
                rosterIndex: unit.rosterIndex,
                alive: true,
            }));

    switch (targetType) {
        case 'single-enemy': {
            result.mode = 'single';
            result.targets = mapTargets(opponentUsername, opponentBoard, {
                enemyTargeting: true,
                skillClasses: effectiveSkill?.classes || [],
            });
            // Allies who let their team's damaging skills target them. They are hit like an enemy
            // would be, so their invulnerability still keeps the skill off them.
            if (skillDamagesItsTarget(effectiveSkill)) {
                result.targets.push(...mapTargets(actingUsername, actorBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }).filter((target) => target.slot !== actorSlot &&
                    isTargetableByAllyDamagingSkills(actorBoard[target.slot])));
            }
            break;
        }
        case 'all-enemy': {
            result.mode = 'all';
            const guardSlots = getAreaSkillGuardSlots(opponentBoard);
            result.targets = mapTargets(opponentUsername, opponentBoard, {
                enemyTargeting: true,
                skillClasses: effectiveSkill?.classes || [],
            }).filter((target) => !guardSlots || guardSlots.has(target.slot));
            break;
        }
        case 'self-and-all-enemies': {
            // Skills that act on the user and every enemy at once (Neji's Heavenly Spin, Zabuza's
            // Hidden Mist): both sides are shown as targets, like an area skill.
            result.mode = 'all';
            const guardSlots = getAreaSkillGuardSlots(opponentBoard);
            result.targets = [
                ...mapTargets(actingUsername, actorBoard, { helpfulTargeting: true })
                    .filter((target) => target.slot === actorSlot),
                ...mapTargets(opponentUsername, opponentBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }).filter((target) => !guardSlots || guardSlots.has(target.slot)),
            ];
            break;
        }
        case 'self': {
            result.mode = 'self';
            result.targets = mapTargets(actingUsername, actorBoard, { helpfulTargeting: true }).filter(
                (t) => t.slot === actorSlot
            );
            break;
        }
        case 'single-ally': {
            result.mode = 'single';
            result.targets = mapTargets(actingUsername, actorBoard, { helpfulTargeting: true }).filter(
                (t) => t.slot !== actorSlot
            );
            break;
        }
        case 'self-or-single-ally': {
            result.mode = 'single';
            result.targets = mapTargets(actingUsername, actorBoard, { helpfulTargeting: true });
            break;
        }
        case 'all-ally':
        case 'all-allies': {
            result.mode = 'all';
            result.targets = mapTargets(actingUsername, actorBoard, { helpfulTargeting: true });
            break;
        }
        case 'single-character': {
            // "One ally or one enemy" -- excludes the caster themself, same as
            // single-ally does, so this differs from self-or-single-ally.
            result.mode = 'single';
            result.targets = [
                ...mapTargets(actingUsername, actorBoard, { helpfulTargeting: true }).filter(
                    (t) => t.slot !== actorSlot
                ),
                ...mapTargets(opponentUsername, opponentBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }),
            ];
            break;
        }
        case 'single-target': {
            result.mode = 'single';
            result.targets = [
                ...mapTargets(actingUsername, actorBoard, { helpfulTargeting: true }),
                ...mapTargets(opponentUsername, opponentBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }),
            ];
            break;
        }
        case 'self-or-single-enemy': {
            result.mode = 'single';
            result.targets = [
                ...mapTargets(actingUsername, actorBoard, { helpfulTargeting: true })
                    .filter((target) => target.slot === actorSlot),
                ...mapTargets(opponentUsername, opponentBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }),
            ];
            break;
        }
        case 'all-target':
        case 'all-characters': {
            result.mode = 'all';
            result.targets = [
                ...mapTargets(actingUsername, actorBoard, { helpfulTargeting: true }),
                ...mapTargets(opponentUsername, opponentBoard, {
                    enemyTargeting: true,
                    skillClasses: effectiveSkill?.classes || [],
                }),
            ];
            break;
        }
        default: {
            result.mode = 'unknown';
            result.targets = [];
            break;
        }
    }

    return result;
};

const validateTargetSelection = ({ mode, targets }, selection) => {
    if (!selection) return false;
    const selectionArr = Array.isArray(selection) ? selection : [selection];
    const availableKeys = new Set((targets || []).map((t) => `${t.username}:${t.slot}`));

    if (mode === 'single' || mode === 'self') {
        if (selectionArr.length !== 1) return false;
        const key = `${selectionArr[0].username}:${selectionArr[0].slot}`;
        return availableKeys.has(key);
    }

    return selectionArr.every((sel) => availableKeys.has(`${sel.username}:${sel.slot}`));
};

const getUnitState = (match, username, slot) => {
    const unit = match?.board?.[username]?.[slot];
    if (!unit) return null;
    return ensureUnitStateShape(unit);
};

const normalizeEnergyCost = (energy = []) => {
    const reservedSpecific = createEmptyChakraCost();
    let requiredRandom = 0;
    (Array.isArray(energy) ? energy : []).forEach((entry) => {
        const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
        if (normalized === 'random') {
            requiredRandom += 1;
            return;
        }
        if (Object.prototype.hasOwnProperty.call(reservedSpecific, normalized)) {
            reservedSpecific[normalized] += 1;
        }
    });
    return { reservedSpecific, requiredRandom };
};

const normalizeSkillCostOverride = (override = {}) => {
    const normalized = normalizeEnergyCost(Array.isArray(override?.energy) ? override.energy : []);
    if (Number.isFinite(override?.requiredRandom)) {
        normalized.requiredRandom = Math.max(0, Number(override.requiredRandom) || 0);
    }
    if (Number.isFinite(override?.random)) {
        normalized.requiredRandom = Math.max(0, Number(override.random) || 0);
    }
    if (override?.reservedSpecific && typeof override.reservedSpecific === 'object') {
        chakraTypes.forEach((type) => {
            if (Number.isFinite(override.reservedSpecific[type])) {
                normalized.reservedSpecific[type] = Math.max(0, Number(override.reservedSpecific[type]) || 0);
            }
        });
    }
    chakraTypes.forEach((type) => {
        if (Number.isFinite(override?.[type])) {
            normalized.reservedSpecific[type] = Math.max(0, Number(override[type]) || 0);
        }
    });
    return normalized;
};

const getSkillCostOverrideForSkill = (actorState, skillId) => {
    if (!skillId) return null;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    let resolvedOverride = null;
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const overrides = status?.metadata?.skillCostOverridesBySkillId;
        if (!overrides || typeof overrides !== 'object') return;
        const overrideByRemaining = status?.metadata?.skillCostOverridesByRemainingTurns;
        const override =
            (overrideByRemaining && typeof overrideByRemaining === 'object'
                ? overrideByRemaining[String(remaining)] || overrideByRemaining[remaining]
                : null) || overrides[skillId];
        if (!override || typeof override !== 'object') return;
        resolvedOverride = normalizeSkillCostOverride(override);
    });
    return resolvedOverride;
};

const getOverrideAllSkillsToAllRandomConfig = (actorState, skillId) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    let resolvedConfig = null;
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const metadata = status?.metadata || {};
        if (!Boolean(metadata.overrideAllSkillsToAllRandom)) return;
        const restrictedSkillIds = Array.isArray(metadata.overrideAllSkillsToAllRandomSkillIdsAny)
            ? metadata.overrideAllSkillsToAllRandomSkillIdsAny
                  .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
                  .filter(Boolean)
            : [];
        if (restrictedSkillIds.length > 0 && !restrictedSkillIds.includes(skillId || '')) {
            return;
        }
        resolvedConfig = metadata;
    });
    return resolvedConfig;
};

const computeBaseEnergyCost = ({ skill, actorState }) => {
    const tierConfig = skill?.energyBySourceStatusMetadata;
    const tierStatus = tierConfig?.statusId && (actorState?.statuses || []).find((status) =>
        status?.id === tierConfig.statusId && (Number(status?.remainingTurns) || 0) > 0
    );
    const tierValue = Math.max(0, Number(tierStatus?.metadata?.[tierConfig?.metadataKey]) || 0);
    const tier = Array.isArray(tierConfig?.tiers)
        ? [...tierConfig.tiers].sort((a, b) => Number(b?.min) - Number(a?.min))
            .find((entry) => tierValue >= Math.max(0, Number(entry?.min) || 0))
        : null;
    return normalizeEnergyCost(Array.isArray(tier?.energy) ? tier.energy : skill?.energy || []);
};

const isEnergyCostIncreased = ({ skill, actorState, cost }) => {
    if (!cost) return false;
    const base = computeBaseEnergyCost({ skill, actorState });
    return (Number(cost.requiredRandom) || 0) > base.requiredRandom ||
        chakraTypes.some((type) => (Number(cost.reservedSpecific?.[type]) || 0) > base.reservedSpecific[type]);
};

const computeStatusEnergyCost = ({ skill, actorState }) => {
    const base = computeBaseEnergyCost({ skill, actorState });
    const skillOverride = getSkillCostOverrideForSkill(actorState, skill?.id || null);
    if (skillOverride) {
        return skillOverride;
    }
    const allRandomOverride = getOverrideAllSkillsToAllRandomConfig(actorState, skill?.id || null);
    if (allRandomOverride) {
        const totalCost =
            chakraTypes.reduce((sum, type) => sum + Math.max(0, Number(base.reservedSpecific?.[type]) || 0), 0) +
            Math.max(0, Number(base.requiredRandom) || 0);
        return {
            reservedSpecific: createEmptyChakraCost(),
            requiredRandom: totalCost,
        };
    }
    const totals = getStatusMetadataTotals(actorState || { statuses: [] });
    const reservedSpecific = { ...base.reservedSpecific };
    chakraTypes.forEach((type) => {
        const reductionKey = `${type}CostReduction`;
        const increaseKey = `${type}CostIncrease`;
        const reduction = Math.max(0, Number(totals[reductionKey]) || 0);
        const increase = Math.max(0, Number(totals[increaseKey]) || 0);
        reservedSpecific[type] = Math.max(0, (reservedSpecific[type] || 0) - reduction + increase);
    });
    // Named skills can cost less random chakra (randomCostReductionForSkillIds: { skillId: amount }).
    const randomReduction = Math.max(0, totals.randomCostReduction) +
        (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce((sum, status) =>
            (Number(status?.remainingTurns) || 0) > 0
                ? sum + Math.max(0, Number(status?.metadata?.randomCostReductionForSkillIds?.[skill?.id]) || 0)
                : sum, 0);
    let randomIncrease = Math.max(0, totals.randomCostIncrease);
    const skillIsMental = hasSkillClass(skill?.classes || [], 'mental');
    if (!skillIsMental) {
        const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
        const nonMentalIncrease = statuses.reduce((sum, status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return sum;
            return sum + Math.max(0, Number(status?.metadata?.nonMentalRandomCostIncrease) || 0);
        }, 0);
        randomIncrease += nonMentalIncrease;
    }
    const skillClassesForCostIncrease = Array.isArray(skill?.classes) ? skill.classes : [];
    const classScopedIncrease = (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce(
        (sum, status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return sum;
            const map =
                status?.metadata?.randomCostIncreaseForSkillClasses &&
                typeof status.metadata.randomCostIncreaseForSkillClasses === 'object'
                    ? status.metadata.randomCostIncreaseForSkillClasses
                    : null;
            if (!map) return sum;
            let statusIncrease = 0;
            Object.entries(map).forEach(([className, amount]) => {
                if (!hasSkillClass(skillClassesForCostIncrease, className)) return;
                statusIncrease = Math.max(statusIncrease, Math.max(0, Number(amount) || 0));
            });
            return sum + statusIncrease;
        },
        0
    );
    randomIncrease += classScopedIncrease;
    // A skill can raise its own later cost (Minato's Flying Thunder God) without replacing it.
    randomIncrease += (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce(
        (sum, status) => (Number(status?.remainingTurns) || 0) > 0
            ? sum + Math.max(0, Number(status?.metadata?.randomCostIncreaseForSkillIds?.[skill?.id]) || 0)
            : sum,
        0
    );
    if (skillHasHarmfulEffects(skill)) {
        randomIncrease += (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce(
            (sum, status) => (Number(status?.remainingTurns) || 0) > 0
                ? sum + Math.max(0, Number(status?.metadata?.randomCostIncreaseForHarmfulSkills) || 0)
                : sum,
            0
        );
    }
    return applyTowerCostDiscounts({ skill, actorState, cost: {
        reservedSpecific,
        requiredRandom: Math.max(0, base.requiredRandom + randomIncrease - randomReduction),
    } });
};

// The effective cost, plus any stun this unit turns into extra cost (stunsBecomeRandomCost).
const computeEffectiveEnergyCost = ({ skill, actorState }) => {
    const cost = computeStatusEnergyCost({ skill, actorState });
    const stunExtra = getStunRandomCostIncrease(actorState, skill);
    if (!(stunExtra > 0)) return cost;
    return { ...cost, requiredRandom: Math.max(0, Number(cost.requiredRandom) || 0) + stunExtra };
};

// Tower augment cost discounts (`towerCostDiscount` on a Tower scroll status; no character
// uses the key). Each discount lowers random chakra first, or one chakra of a named or
// required type, and never takes a skill's total cost below 1.
//   { amount, minTotal, skillClassesAny, excludeSkillIds, chakraType, requireRandom,
//     fallbackSpecific, spent }
const applyTowerCostDiscounts = ({ skill, actorState, cost }) => {
    const discounts = (Array.isArray(actorState?.statuses) ? actorState.statuses : [])
        .filter((status) => (Number(status?.remainingTurns) || 0) > 0 && status?.metadata?.towerScroll &&
            status.metadata.towerCostDiscount)
        .flatMap((status) => [].concat(status.metadata.towerCostDiscount));
    if (!discounts.length) return cost;
    const reservedSpecific = { ...(cost.reservedSpecific || {}) };
    let requiredRandom = Math.max(0, Number(cost.requiredRandom) || 0);
    const total = () => requiredRandom + Object.values(reservedSpecific).reduce((sum, value) => sum + (Number(value) || 0), 0);
    discounts.forEach((discount) => {
        if (!discount || discount.spent) return;
        if (Array.isArray(discount.skillClassesAny) && discount.skillClassesAny.length &&
            !discount.skillClassesAny.some((entry) => hasSkillClass(skill?.classes || [], entry))) return;
        if (Array.isArray(discount.excludeSkillIds) && discount.excludeSkillIds.includes(skill?.id)) return;
        if (Array.isArray(discount.skillIds) && !discount.skillIds.includes(skill?.id)) return;
        if (total() < Math.max(2, Number(discount.minTotal) || 2)) return;
        let amount = Math.max(0, Math.min(Number(discount.amount) || 1, total() - 1));
        if (discount.chakraType) {
            const type = String(discount.chakraType).toLowerCase();
            const cut = Math.min(amount, Math.max(0, Number(reservedSpecific[type]) || 0));
            reservedSpecific[type] = (Number(reservedSpecific[type]) || 0) - cut;
            return;
        }
        if (requiredRandom > 0) {
            const cut = Math.min(amount, requiredRandom);
            requiredRandom -= cut;
            amount -= cut;
        } else if (discount.requireRandom) {
            return;
        }
        if (amount > 0 && discount.fallbackSpecific) {
            const type = Object.keys(reservedSpecific).find((key) => (Number(reservedSpecific[key]) || 0) > 0);
            if (type) reservedSpecific[type] -= 1;
        }
    });
    return { ...cost, reservedSpecific, requiredRandom };
};

const getEffectiveEnergyCostCountForTypes = (skill, actorState, energyTypes = []) => {
    const normalizedTypes = Array.isArray(energyTypes)
        ? energyTypes
              .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
              .filter(Boolean)
        : [];
    if (!normalizedTypes.length) return 0;
    const effectiveCost = computeEffectiveEnergyCost({ skill, actorState });
    return normalizedTypes.reduce(
        (sum, type) => sum + Math.max(0, Number(effectiveCost?.reservedSpecific?.[type]) || 0),
        0
    );
};

const hasStatus = (actorState, statusId) =>
    Array.isArray(actorState?.statuses) &&
    actorState.statuses.some((status) => status?.id === statusId && (status.remainingTurns || 0) > 0);

// "Cannot die" (cannotDie): health never drops below 1, and kills and executes have no effect.
const isUnitImmortal = (unit) => Boolean(unit) && hasStatusMetadataFlag(ensureUnitStateShape(unit), 'cannotDie');

const hasStatusMetadataFlag = (actorState, flagName) =>
    Array.isArray(actorState?.statuses) &&
    actorState.statuses.some((status) => {
        return isStatusActiveForMetadata(status) && Boolean(status?.metadata?.[flagName]);
    });

const isUnitImmuneToChakraLoss = (unit) => {
    if (!unit || unit.alive === false) return false;
    const state = ensureUnitStateShape(unit);
    return hasStatusMetadataFlag(state, 'immuneToChakraRemovalAndStealing') ||
        hasStatusMetadataFlag(state, 'ignoreHarmfulNonDamageEffects');
};

// The match whose turn is being resolved. applyStatus has no match argument, so stun
// adjustments that depend on the unit applying the stun read the board from here. It is set
// only while resolvePendingTurnSkills or tickStatusesForTurnEnd runs (both synchronous).
let activeResolution = null;

// Tower augment hooks (services/tower/towerAugmentEffects.js registers them). They are only
// ever consulted for matches whose mode is 'tower', so ordinary matches never reach them.
let towerHooks = null;
const setTowerHooks = (hooks) => { towerHooks = hooks && typeof hooks === 'object' ? hooks : null; };
const towerHooksFor = (match) => (towerHooks && match && match.mode === 'tower' ? towerHooks : null);
const sumDestructibleDefense = (unit) => (Array.isArray(unit?.state?.statuses) ? unit.state.statuses : [])
    .reduce((sum, status) => ((Number(status?.remainingTurns) || 0) > 0
        ? sum + Math.max(0, Number(status?.metadata?.destructibleDefensePoints) || 0) : sum), 0);
const runWithActiveResolution = (match, run) => {
    const previous = activeResolution;
    activeResolution = match && typeof match === 'object'
        ? { match, controlEffectUsers: new Set() }
        : null;
    try {
        return run();
    } finally {
        activeResolution = previous;
    }
};

const sumActiveStatusMetadata = (state, metadataKey, ownerUnit = null) =>
    (Array.isArray(state?.statuses) ? state.statuses : []).reduce((sum, status) =>
        isStatusActiveForMetadata(status, ownerUnit)
            ? sum + Math.max(0, Number(status?.metadata?.[metadataKey]) || 0) : sum, 0);

const isStunStatusMetadata = (statusId, metadata = {}) =>
    statusId === 'stunned' ||
    Boolean(metadata?.cannotUseSkills) ||
    Boolean(metadata?.cannotUseHarmfulSkills) ||
    Boolean(metadata?.cannotUseHelpfulSkills) ||
    Boolean(metadata?.cannotUseNonMentalSkills) ||
    Boolean(metadata?.cannotUseNonStrategicSkills) ||
    (Array.isArray(metadata?.cannotUseSkillClasses) && metadata.cannotUseSkillClasses.length > 0) ||
    (Array.isArray(metadata?.cannotUseSkillIndices) && metadata.cannotUseSkillIndices.length > 0);

// A stun that locks only some skills (by class, harmful/helpful, or slot), not every skill.
const isPartialStunMetadata = (statusId, metadata = {}) =>
    statusId !== 'stunned' && !metadata?.cannotUseSkills && isStunStatusMetadata(statusId, metadata);

// A unit with partialStunsBecomeFull (Pakkun's Tracking Dog mark) takes every harmful partial
// stun as a full stun. Runs before stun immunities are checked, so they see the full stun.
const promotePartialStunForTarget = (targetState, statusId, metadata) => {
    if (!metadata?.harmful || !isPartialStunMetadata(statusId, metadata)) return metadata;
    if (!hasStatusMetadataFlag(targetState, 'partialStunsBecomeFull')) return metadata;
    const tooltip = typeof metadata.tooltipText === 'string' && metadata.tooltipText ? `${metadata.tooltipText} ` : '';
    return { ...metadata, cannotUseSkills: true, tooltipText: `${tooltip}This stun became a full stun: this character cannot use any skills.` };
};

// The stun locks a status carries, in the shape Mental Overwhelm copies onto the stunner.
const STUN_LOCK_FLAG_KEYS = ['cannotUseSkills', 'cannotUseHarmfulSkills', 'cannotUseHelpfulSkills',
    'cannotUseNonMentalSkills', 'cannotUseNonStrategicSkills'];
const STUN_LOCK_LIST_KEYS = ['cannotUseSkillClasses', 'cannotUseSkillIndices'];

// A unit with stunsBecomeRandomCost (Rehabilitated Gaara's Sand Cleanse) is never stopped by a
// stun. The stun still lands as a status (so "is affected by" checks, cleanses and stun counts see
// it), but its locks move to stunLocksAsCost: while it lasts, each skill it would lock costs
// stunRandomCostIncrease more random chakra instead. Slot locks (cannotUseSkillIndices) still lock.
const convertStunToCostForTarget = (targetState, statusId, metadata) => {
    if (!metadata?.harmful || !isStunStatusMetadata(statusId, metadata)) return metadata;
    if (metadata.cannotIgnoreStuns || hasStatusMetadataFlag(targetState, 'cannotIgnoreStuns')) return metadata;
    const extra = (Array.isArray(targetState?.statuses) ? targetState.statuses : []).reduce((most, status) =>
        (isStatusActiveForMetadata(status)
            ? Math.max(most, Math.max(0, Number(status?.metadata?.stunsBecomeRandomCost) || 0)) : most), 0);
    if (!(extra > 0)) return metadata;
    const { cannotUseSkillIndices, ...locks } = mergeStunLocks({}, { ...metadata, statusId });
    if (!Object.keys(locks).length) return metadata;
    const next = { ...metadata };
    STUN_LOCK_FLAG_KEYS.forEach((key) => { delete next[key]; });
    delete next.cannotUseSkillClasses;
    const tooltip = typeof next.tooltipText === 'string' && next.tooltipText ? `${next.tooltipText} ` : '';
    return {
        ...next,
        stunLocksAsCost: locks,
        stunRandomCostIncrease: extra,
        tooltipText: `${tooltip}This stun doesn't stop this character: ${describeStunLocks(locks)} cost ${extra} more random chakra instead.`,
    };
};

// Gaining stunsBecomeRandomCost (Nidaime's Water Formation Wall) frees the unit from stuns it
// already has too: each one is turned into extra cost, as if it had landed now.
const convertExistingStunsToCost = (targetState) => {
    (Array.isArray(targetState?.statuses) ? targetState.statuses : []).forEach((status) => {
        if (!status?.metadata || status.metadata.stunLocksAsCost) return;
        if ((Number(status.remainingTurns) || 0) <= 0) return;
        status.metadata = convertStunToCostForTarget(targetState, status.id, status.metadata);
    });
};

// Whether a set of stun locks (as stored in stunLocksAsCost) covers a skill.
const stunLocksCoverSkill = (locks, skill) => {
    if (!locks || typeof locks !== 'object') return false;
    if (locks.cannotUseSkills) return true;
    const harmful = skillHasHarmfulEffects(skill);
    if (harmful && locks.cannotUseHarmfulSkills) return true;
    if (!harmful && locks.cannotUseHelpfulSkills) return true;
    const classes = Array.isArray(skill?.classes) ? skill.classes : [];
    if ((locks.cannotUseNonMentalSkills || locks.cannotUseNonStrategicSkills) && !hasSkillClass(classes, 'strategic')) return true;
    return (Array.isArray(locks.cannotUseSkillClasses) ? locks.cannotUseSkillClasses : [])
        .some((entry) => hasSkillClass(classes, entry));
};

// The extra random chakra a skill costs because of stuns turned into costs: the largest one that
// covers it, so two stuns at once still cost only the extra amount once.
const getStunRandomCostIncrease = (actorState, skill) =>
    (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce((most, status) => {
        if ((Number(status?.remainingTurns) || 0) <= 0) return most;
        if (!stunLocksCoverSkill(status?.metadata?.stunLocksAsCost, skill)) return most;
        return Math.max(most, Math.max(0, Number(status.metadata.stunRandomCostIncrease) || 0));
    }, 0);
const mergeStunLocks = (base = {}, incoming = {}) => {
    const merged = {};
    STUN_LOCK_FLAG_KEYS.forEach((key) => {
        if (base?.[key] || incoming?.[key] || (key === 'cannotUseSkills' && incoming?.statusId === 'stunned')) {
            merged[key] = true;
        }
    });
    STUN_LOCK_LIST_KEYS.forEach((key) => {
        const values = [...(Array.isArray(base?.[key]) ? base[key] : []),
            ...(Array.isArray(incoming?.[key]) ? incoming[key] : [])];
        const unique = Array.from(new Set(values.map((value) =>
            (typeof value === 'string' ? value.trim().toLowerCase() : value))))
            .filter((value) => value !== '' && value !== null && value !== undefined);
        if (unique.length) merged[key] = unique;
    });
    return merged;
};

const describeStunLocks = (locks = {}) => {
    if (locks.cannotUseSkills) return 'all skills';
    const parts = [];
    (Array.isArray(locks.cannotUseSkillClasses) ? locks.cannotUseSkillClasses : []).forEach((entry) => {
        if (typeof entry === 'string' && entry) parts.push(`${entry.charAt(0).toUpperCase()}${entry.slice(1)} skills`);
    });
    if (locks.cannotUseHarmfulSkills) parts.push('harmful skills');
    if (locks.cannotUseHelpfulSkills) parts.push('helpful skills');
    if (locks.cannotUseNonMentalSkills) parts.push('non-Strategic skills');
    if (locks.cannotUseNonStrategicSkills) parts.push('non-Strategic skills');
    if (Array.isArray(locks.cannotUseSkillIndices) && locks.cannotUseSkillIndices.length) {
        parts.push(locks.cannotUseSkillIndices.length === 1 ? 'one skill' : 'some skills');
    }
    if (!parts.length) return 'no skills';
    return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
};

// A passive with recordEnemyStunners ({ statusId, tooltipText }) marks each enemy that stuns its
// owner's team. The mark keeps the union of the stun locks used and lasts until the end of the
// watcher's next turn, so skills like Mental Overwhelm can target that enemy and copy the stun.
const recordEnemyStunner = ({ match, targetState, sourceUsername, sourceSlot, statusId, metadata }) => {
    if (!match?.board || !sourceUsername || !Number.isInteger(sourceSlot)) return;
    const targetUsername = Object.keys(match.board).find((username) =>
        (match.board[username] || []).some((unit) => unit?.state === targetState));
    if (!targetUsername || targetUsername === sourceUsername) return;
    const stunner = match.board?.[sourceUsername]?.[sourceSlot];
    if (!stunner || stunner.alive === false) return;
    const locks = mergeStunLocks({}, { ...(metadata || {}), statusId });
    (match.board[targetUsername] || []).forEach((watcher, watcherSlot) => {
        if (!watcher || watcher.alive === false) return;
        const config = ensureUnitStateShape(watcher).statuses.find((status) =>
            isStatusActiveForMetadata(status, watcher) &&
            status?.metadata?.recordEnemyStunners?.statusId)?.metadata?.recordEnemyStunners;
        if (!config) return;
        const stunnerState = ensureUnitStateShape(stunner);
        const previous = stunnerState.statuses.find((status) =>
            status?.id === config.statusId && (Number(status.remainingTurns) || 0) > 0);
        applyStatus({
            targetState: stunnerState, statusId: config.statusId, duration: 1,
            sourceUsername: targetUsername, sourceSlot: watcherSlot,
            metadata: {
                cannotBeCleansed: true, endsOnSourceDeath: true, turnDurationAnchor: 'source_turn',
                ...(config.statusIcon ? { statusIcon: config.statusIcon } : {}),
                recordedStunLocks: mergeStunLocks(previous?.metadata?.recordedStunLocks, locks),
                tooltipText: config.tooltipText || 'This character stunned an enemy this turn.',
            },
            fresh: false,
        });
    });
};

// A unit marked with onOutgoingControlEffectExtendSourceStatus (Young Kakashi's White Fang
// Slash and Amateur Raikiri) lengthens the marking character's status whenever it uses a
// chakra removal, chakra stealing, or stun effect. Each marked unit counts once per resolution.
const noteOutgoingControlEffectUse = ({ match, sourceUsername, sourceSlot }) => {
    if (!match || !sourceUsername || !Number.isInteger(sourceSlot)) return;
    const sourceUnit = match.board?.[sourceUsername]?.[sourceSlot];
    if (!sourceUnit || sourceUnit.alive === false) return;
    const marks = ensureUnitStateShape(sourceUnit).statuses.filter((status) =>
        isStatusActiveForMetadata(status, sourceUnit) &&
        status?.metadata?.onOutgoingControlEffectExtendSourceStatus?.statusId);
    if (!marks.length) return;
    const userKey = `${sourceUsername}:${sourceSlot}`;
    const tracked = activeResolution?.match === match ? activeResolution.controlEffectUsers : null;
    if (tracked?.has(userKey)) return;
    tracked?.add(userKey);
    const extendedKeys = new Set();
    marks.forEach((mark) => {
        const config = mark.metadata.onOutgoingControlEffectExtendSourceStatus;
        const amount = Math.max(0, Number(config.amount) || 0);
        const ownerUnit = Number.isInteger(mark.sourceSlot)
            ? match.board?.[mark.sourceUsername]?.[mark.sourceSlot] : null;
        const extendKey = `${mark.sourceUsername}:${mark.sourceSlot}:${config.statusId}`;
        if (!amount || !ownerUnit || ownerUnit.alive === false || extendedKeys.has(extendKey)) return;
        const extended = ensureUnitStateShape(ownerUnit).statuses.find((status) =>
            status?.id === config.statusId && (Number(status.remainingTurns) || 0) > 0);
        if (!extended) return;
        extendedKeys.add(extendKey);
        extended.remainingTurns = (Number(extended.remainingTurns) || 0) + amount;
    });
};

// Chakra a removal or stealing effect actually takes after the user's outgoing reductions.
const reduceOutgoingChakraLoss = ({ match, sourceUsername, sourceSlot, amount }) => {
    const requested = Math.max(0, Number(amount) || 0);
    const sourceUnit = Number.isInteger(sourceSlot) ? match?.board?.[sourceUsername]?.[sourceSlot] : null;
    if (!sourceUnit) return requested;
    noteOutgoingControlEffectUse({ match, sourceUsername, sourceSlot });
    const reduction = sumActiveStatusMetadata(
        ensureUnitStateShape(sourceUnit), 'outgoingChakraLossReduction', sourceUnit);
    return Math.max(0, requested - reduction);
};

// Nohara Rin's Caretaker: a healer's passive adds healing when the recipient is at or below a
// health threshold at the moment it is healed.
const getSourceLowHealthHealingBonus = ({ match, sourceUsername, sourceSlot, targetUnit }) => {
    if (!match || !targetUnit || !sourceUsername || !Number.isInteger(sourceSlot)) return 0;
    const sourceUnit = match.board?.[sourceUsername]?.[sourceSlot];
    if (!sourceUnit || sourceUnit.alive === false) return 0;
    const targetHp = Math.max(0, Number(targetUnit.hp) || 0);
    return ensureUnitStateShape(sourceUnit).statuses.reduce((sum, status) => {
        const bonus = status?.metadata?.healBonusWhenTargetHpAtMost;
        if (!bonus || !isStatusActiveForMetadata(status, sourceUnit)) return sum;
        return targetHp <= Math.max(0, Number(bonus.threshold) || 0)
            ? sum + Math.max(0, Number(bonus.amount) || 0) : sum;
    }, 0);
};

// Young Kakashi's Lone Wolf: extra damage for each fallen ally.
const getDeadAllyDamageBonus = ({ match, actorUnit, actorState, actorUsername, skillClasses = [] }) => {
    const allies = Array.isArray(match?.board?.[actorUsername]) ? match.board[actorUsername] : [];
    const deadAllies = allies.filter((unit) => unit && unit !== actorUnit && unit.alive === false).length;
    if (!deadAllies) return 0;
    return (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce((sum, status) => {
        const config = status?.metadata?.damageBonusPerDeadAlly;
        if (!config || !isStatusActiveForMetadata(status, actorUnit)) return sum;
        const classes = Array.isArray(config.skillClassesAny) ? config.skillClassesAny : [];
        if (classes.length > 0 && !classes.some((entry) => hasSkillClass(skillClasses, entry))) return sum;
        return sum + deadAllies * Math.max(0, Number(config.amount) || 0);
    }, 0);
};

// Tower augment hooks. Only Tower scroll statuses carry these `tower*` keys (no character
// definition uses them), so ordinary matches never reach a non-zero adjustment.
//  towerDirectDamagePercent: extra % on a skill's direct (non-affliction) hits; optionally
//    limited by towerDirectDamagePercentSkillClassesAny. Honors activeWhileOwnerCurrentHp*.
//  towerBonusDamageVsStunned: flat bonus on hits against a stunned enemy.
//  towerBonusDamageVsTargetHpBelow: { below, amount } flat bonus against an enemy whose
//    health is below `below` before the hit.
const getTowerAugmentDamageAdjustment = ({ actorUnit, actorState, targetUnit, targetState, amount, afflictionDamage, skillClasses = [] }) => {
    const base = Math.max(0, Number(amount) || 0);
    if (base <= 0) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    let flat = 0;
    let percent = 0;
    statuses.forEach((status) => {
        const metadata = status?.metadata;
        if (!metadata || !metadata.towerScroll || !isStatusActiveForMetadata(status, actorUnit)) return;
        const vsStunned = Math.max(0, Number(metadata.towerBonusDamageVsStunned) || 0);
        if (vsStunned > 0 && isUnitStunned(targetState, targetUnit)) flat += vsStunned;
        const lowHp = metadata.towerBonusDamageVsTargetHpBelow;
        if (lowHp && Number(targetUnit?.hp) < Number(lowHp.below)) flat += Math.max(0, Number(lowHp.amount) || 0);
        const pct = Math.max(0, Number(metadata.towerDirectDamagePercent) || 0);
        if (pct > 0 && !afflictionDamage) {
            const classes = Array.isArray(metadata.towerDirectDamagePercentSkillClassesAny)
                ? metadata.towerDirectDamagePercentSkillClassesAny : [];
            if (!classes.length || classes.some((entry) => hasSkillClass(skillClasses, entry))) percent += pct;
        }
    });
    return flat + Math.floor(((base + flat) * percent) / 100);
};

// Metadata a harmful status keeps when its owner ignores enemy non-damage effects.
const DAMAGE_ONLY_STATUS_KEYS = [
    'harmful', 'afflictionDamage', 'turnEndDamage', 'turnEndTrigger', 'turnEndSkillClasses',
    'turnEndDamageRequiresNoTeamChakra', 'ignoreTargetDamageReduction', 'ignoreTargetDestructibleDefense',
    'turnDurationAnchor', 'ongoingClass', 'removeOnSourceDeath', 'endsOnSourceDeath', 'triggerOnApply',
    'invisible', 'hideTooltipFromEnemy', 'hideTooltipFromUnitOwner',
    'onOwnerUseSkillTrigger', 'ownerUseTriggerRequiresLivingSource',
    'sharedFirstTriggerUnlessSourceStatusId', 'statusIcon', 'sourceSkillName',
    'controlSkillClasses', 'controlSkillHarmful',
];

// Passives cannot be removed or ignored, and that covers the statuses they create on any unit.
const markFromPassive = (metadata = {}) => ({ ...(metadata || {}), fromPassive: true, cannotBeCleansed: true });
const isPassiveStatus = (status) => status?.metadata?.passive === true || status?.metadata?.fromPassive === true;

const getIgnoreNonDamageOwnerUsername = (state) => {
    const status = (Array.isArray(state?.statuses) ? state.statuses : []).find((entry) =>
        isStatusActiveForMetadata(entry) && entry?.metadata?.ignoreHarmfulNonDamageEffects);
    return status ? status.sourceUsername || null : undefined;
};

const ignoresNonDamageEffectsFrom = (state, sourceUsername) => {
    const ownerUsername = getIgnoreNonDamageOwnerUsername(state);
    return ownerUsername !== undefined && Boolean(sourceUsername) && sourceUsername !== ownerUsername;
};

// Returns the damage-only part of an enemy status, or null when nothing damaging remains.
const toDamageOnlyStatusMetadata = (metadata = {}) => {
    const turnEndDamage = Math.max(0, Number(metadata.turnEndDamage) || 0);
    const ownerUseDamage = (Array.isArray(metadata.onOwnerUseSkillEffects) ? metadata.onOwnerUseSkillEffects : [])
        .filter((effect) => effect?.type === 'damage');
    if (turnEndDamage <= 0 && ownerUseDamage.length === 0) return null;
    const kept = Object.fromEntries(DAMAGE_ONLY_STATUS_KEYS
        .filter((key) => metadata[key] !== undefined).map((key) => [key, metadata[key]]));
    if (ownerUseDamage.length > 0) kept.onOwnerUseSkillEffects = ownerUseDamage;
    const amount = turnEndDamage || Math.max(0, Number(ownerUseDamage[0]?.amount) || 0);
    kept.tooltipText = `This character takes ${amount} damage from this effect. Its other effects are ignored.`;
    return kept;
};

const ignoreExistingEnemyNonDamageStatuses = (state, ownerUsername) => {
    state.statuses = (Array.isArray(state.statuses) ? state.statuses : []).flatMap((status) => {
        if (!status?.metadata?.harmful || !status.sourceUsername || status.sourceUsername === ownerUsername ||
            isPassiveStatus(status)) {
            return [status];
        }
        const metadata = toDamageOnlyStatusMetadata(status.metadata);
        return metadata ? [{ ...status, metadata }] : [];
    });
};

const pickRandomEntry = (entries = []) => {
    if (!Array.isArray(entries) || !entries.length) return null;
    return entries[Math.floor(Math.random() * entries.length)] || null;
};

const parseTrackedUnitKey = (rawValue) => {
    if (typeof rawValue !== 'string' || !rawValue) return null;
    const [username, slotRaw] = rawValue.split(':');
    const slot = Number.parseInt(slotRaw, 10);
    if (!username || !Number.isInteger(slot) || slot < 0) return null;
    return { username, slot };
};

const pickTrackedEnemyEntry = ({
    aliveEnemyEntries = [],
    opponentUsername = '',
    strategy = '',
    previousKey = '',
    mustChangeTarget = false,
}) => {
    if (!Array.isArray(aliveEnemyEntries) || !aliveEnemyEntries.length) return null;
    const normalizedStrategy =
        typeof strategy === 'string' ? strategy.trim().toLowerCase() : '';
    const previous = parseTrackedUnitKey(previousKey);
    let pool = aliveEnemyEntries.slice();
    const shouldAvoidPrevious =
        mustChangeTarget ||
        normalizedStrategy === 'nearest-other-enemy' ||
        normalizedStrategy === 'different-random-enemy';
    if (shouldAvoidPrevious && previous && pool.length > 1) {
        const filtered = pool.filter((entry) => {
            const slot = Number.isInteger(entry?.enemySlot) ? entry.enemySlot : Number.parseInt(entry?.enemySlot, 10);
            return !(opponentUsername === previous.username && slot === previous.slot);
        });
        if (filtered.length > 0) {
            pool = filtered;
        }
    }
    if (
        (normalizedStrategy === 'nearest-enemy' || normalizedStrategy === 'nearest-other-enemy') &&
        previous
    ) {
        const sameTeamPool = pool.filter(
            (entry) => entry && opponentUsername === previous.username && Number.isInteger(entry.enemySlot)
        );
        const distancePool = sameTeamPool.length > 0 ? sameTeamPool : pool;
        return (
            distancePool
                .slice()
                .sort((a, b) => {
                    const distanceA = Math.abs(Number(a.enemySlot) - previous.slot);
                    const distanceB = Math.abs(Number(b.enemySlot) - previous.slot);
                    if (distanceA !== distanceB) return distanceA - distanceB;
                    return Number(a.enemySlot) - Number(b.enemySlot);
                })[0] || null
        );
    }
    return pickRandomEntry(pool);
};

const getTemplateMetadataValue = (metadata = {}, key = '') => {
    if (!metadata || typeof metadata !== 'object' || !key) return undefined;
    if (metadata[key] !== undefined && metadata[key] !== null) {
        return metadata[key];
    }
    const normalizedKey = String(key).toLowerCase();
    const matchedEntry = Object.entries(metadata).find(([entryKey, entryValue]) => {
        if (entryValue === undefined || entryValue === null) return false;
        return String(entryKey).toLowerCase() === normalizedKey;
    });
    return matchedEntry ? matchedEntry[1] : undefined;
};

const renderTooltipTemplate = (template, metadata = {}) => {
    if (typeof template !== 'string' || !template) return template;
    return template.replace(/\{([a-zA-Z0-9_]+)\}|\[([a-zA-Z0-9_]+)\]/g, (_, braceKey, bracketKey) => {
        const key = braceKey || bracketKey || '';
        const value = getTemplateMetadataValue(metadata, key);
        if (value === undefined || value === null) return '';
        return String(value);
    });
};

// Tooltips written with a fixed number ("has 30 destructible defense") are rewritten to the
// status's current points so they stay accurate as the defense is damaged or restored.
const DESTRUCTIBLE_DEFENSE_TOOLTIP_PATTERN =
    /\b\d+(\s+(?:points? of\s+)?(?:permanent\s+)?destructible defense)/gi;
const syncDestructibleDefenseTooltip = (metadata) => {
    if (!metadata || typeof metadata.tooltipText !== 'string') return metadata;
    const points = Number(metadata.destructibleDefensePoints);
    if (!Number.isFinite(points)) return metadata;
    const tooltipText = metadata.tooltipText.replace(DESTRUCTIBLE_DEFENSE_TOOLTIP_PATTERN,
        (match, phrase) => `${Math.max(0, points)}${phrase}`);
    return tooltipText === metadata.tooltipText ? metadata : { ...metadata, tooltipText };
};

const changeStatusMetadataStack = (status, key, amount) => {
    if (!status || typeof key !== 'string' || !key || !Number.isFinite(Number(amount))) return;
    const metadata = status.metadata || {};
    const current = Math.max(0, Number(metadata[key]) || 0);
    // Optional per-key ceiling (e.g. Gaara's Sand Flow) for stacks gained outside applyStatus.
    const capValue = Number(metadata?.stackCapsByKey?.[key]);
    let nextValue = Math.max(0, current + Number(amount));
    if (Number.isFinite(capValue) && capValue >= 0) nextValue = Math.min(capValue, nextValue);
    status.metadata = { ...metadata, [key]: nextValue };
    if (typeof status.metadata.tooltipTextTemplate === 'string' && status.metadata.tooltipTextTemplate) {
        status.metadata.tooltipText = renderTooltipTemplate(status.metadata.tooltipTextTemplate, status.metadata);
    }
};

// consumeStackOnEnemyDamagingSkill: { metadataKey, amount = 1 } — the stack shrinks each time a
// damaging enemy skill reaches the owner. Derived values (stackDerivedNumericKeys) follow the
// new count, and the status ends when no stacks remain.
const consumeStacksOnEnemyDamagingSkill = (unit) => {
    const state = ensureUnitStateShape(unit);
    let removedAny = false;
    state.statuses.forEach((status) => {
        const config = status?.metadata?.consumeStackOnEnemyDamagingSkill;
        if (!config?.metadataKey || !isStatusActiveForMetadata(status, unit)) return;
        const key = config.metadataKey;
        const amount = Math.max(1, Number(config.amount) || 1);
        const nextValue = Math.max(0, (Number(status.metadata[key]) || 0) - amount);
        const metadata = { ...status.metadata, [key]: nextValue };
        const derived = metadata.stackDerivedNumericKeys;
        if (metadata.stackMetadataKey === key && derived && typeof derived === 'object') {
            Object.entries(derived).forEach(([derivedKey, multiplier]) => {
                if (derivedKey) metadata[derivedKey] = nextValue * (Number(multiplier) || 0);
            });
        }
        if (typeof metadata.tooltipTextTemplate === 'string' && metadata.tooltipTextTemplate) {
            metadata.tooltipText = renderTooltipTemplate(metadata.tooltipTextTemplate, metadata);
        }
        status.metadata = metadata;
        if (nextValue <= 0) {
            status.remainingTurns = 0;
            removedAny = true;
        }
    });
    if (removedAny) {
        state.statuses = state.statuses.filter((status) =>
            !(status?.metadata?.consumeStackOnEnemyDamagingSkill && (Number(status.remainingTurns) || 0) <= 0));
    }
};

const refreshDerivedStatusTooltips = (targetState) => {
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    if (!statuses.length) return;
    const activeStatuses = statuses.filter((status) => (Number(status?.remainingTurns) || 0) > 0);
    statuses.forEach((status) => {
        const metadata = status?.metadata || {};
        const aggregateStatusIds = Array.isArray(metadata.tooltipAggregateStatusIds)
            ? metadata.tooltipAggregateStatusIds.filter((entry) => typeof entry === 'string' && entry)
            : [];
        const aggregateMetadataKey =
            typeof metadata.tooltipAggregateMetadataKey === 'string' && metadata.tooltipAggregateMetadataKey
                ? metadata.tooltipAggregateMetadataKey
                : '';
        if (!aggregateStatusIds.length || !aggregateMetadataKey) {
            if (typeof metadata.tooltipTextTemplate === 'string' && metadata.tooltipTextTemplate) {
                status.metadata = {
                    ...metadata,
                    tooltipText: renderTooltipTemplate(metadata.tooltipTextTemplate, metadata),
                };
            } else if (status?.metadata) {
                status.metadata = syncDestructibleDefenseTooltip(metadata);
            }
            return;
        }
        const aggregateSet = new Set(aggregateStatusIds);
        const total = activeStatuses.reduce((sum, entry) => {
            if (!aggregateSet.has(entry?.id)) return sum;
            return sum + Math.max(0, Number(entry?.metadata?.[aggregateMetadataKey]) || 0);
        }, 0);
        const nextMetadata = {
            ...metadata,
            [aggregateMetadataKey]: total,
        };
        if (typeof metadata.tooltipTextTemplate === 'string' && metadata.tooltipTextTemplate) {
            nextMetadata.tooltipText = renderTooltipTemplate(metadata.tooltipTextTemplate, nextMetadata);
        }
        status.metadata = nextMetadata;
    });
};

const consumeStatus = (actorState, statusId) => {
    if (!Array.isArray(actorState?.statuses)) return;
    const nextStatuses = actorState.statuses.filter(
        (status) => status?.id !== statusId || status?.metadata?.passive === true
    );
    if (nextStatuses.length !== actorState.statuses.length) {
        actorState.statuses = nextStatuses;
        refreshDerivedStatusTooltips(actorState);
    }
};

const getCastStartNextUsedSkillCooldownAdjustment = (castStartStatuses = []) => {
    if (!Array.isArray(castStartStatuses) || !castStartStatuses.length) {
        return { amount: 0, statusIdsToConsume: [] };
    }
    return castStartStatuses.reduce(
        (result, status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return result;
            const metadata = status?.metadata || {};
            const adjustment = Number(metadata?.nextUsedSkillCooldownAdjustment) || 0;
            if (!adjustment) return result;
            result.amount += adjustment;
            if (metadata?.consumeOnNextSkillUse !== false && typeof status?.id === 'string' && status.id) {
                result.statusIdsToConsume.push(status.id);
            }
            return result;
        },
        { amount: 0, statusIdsToConsume: [] }
    );
};

const doesEffectConditionMatch = ({
    condition,
    actorState,
    targetState,
    actorUnit,
    targetUnit,
    actorUsername = null,
    targetUsername = null,
}) => {
    if (!condition || typeof condition !== 'object') return true;
    if (Array.isArray(condition.all) && condition.all.length > 0) {
        return condition.all.every((entry) =>
            doesEffectConditionMatch({
                condition: entry,
                actorState,
                targetState,
                actorUnit,
                targetUnit,
                actorUsername,
                targetUsername,
            })
        );
    }
    const scope = condition.scope === 'target' ? 'target' : 'self';
    const scopedState = scope === 'target' ? targetState : actorState;
    if (!scopedState) return false;
    const targetRelation = typeof condition?.targetRelation === 'string' ? condition.targetRelation.trim().toLowerCase() : '';
    if (targetRelation) {
        const sameUnit = Boolean(actorUnit && targetUnit && actorUnit === targetUnit);
        const sameTeam = Boolean(
            typeof actorUsername === 'string' &&
                typeof targetUsername === 'string' &&
                actorUsername &&
                targetUsername &&
                actorUsername === targetUsername
        );
        if (targetRelation === 'self' && !sameUnit) return false;
        if (targetRelation === 'ally' && (!sameTeam || sameUnit)) return false;
        if (targetRelation === 'enemy' && sameTeam) return false;
    }
    if (condition.statusId && !hasStatus(scopedState, condition.statusId)) return false;
    if (condition.statusId && condition.statusFromActor) {
        const actorSlot = Number.isInteger(actorUnit?.slot) ? actorUnit.slot : null;
        const appliedByActor = (scopedState.statuses || []).some((status) =>
            status?.id === condition.statusId &&
            (Number(status?.remainingTurns) || 0) > 0 &&
            status?.sourceUsername === actorUsername &&
            (actorSlot === null || status?.sourceSlot === actorSlot)
        );
        if (!appliedByActor) return false;
    }
    if (
        Array.isArray(condition?.statusIdsAny) &&
        condition.statusIdsAny.length > 0 &&
        !condition.statusIdsAny.some((statusId) => hasStatus(scopedState, statusId))
    ) {
        return false;
    }
    if (condition.missingStatusId && hasStatus(scopedState, condition.missingStatusId)) return false;
    if (condition.statusMetadataAtLeast && typeof condition.statusMetadataAtLeast === 'object') {
        const statusId = condition.statusMetadataAtLeast.statusId;
        const metadataKey = condition.statusMetadataAtLeast.metadataKey;
        const minValue = Number(condition.statusMetadataAtLeast.value) || 0;
        if (!statusId || !metadataKey) return false;
        const status = Array.isArray(scopedState.statuses)
            ? scopedState.statuses.find(
                  (entry) => entry?.id === statusId && (Number(entry?.remainingTurns) || 0) > 0
              )
            : null;
        const metadataValue = Math.max(0, Number(status?.metadata?.[metadataKey]) || 0);
        if (metadataValue < minValue) return false;
    }
    if (condition.statusMetadataEquals && typeof condition.statusMetadataEquals === 'object') {
        const statusId = condition.statusMetadataEquals.statusId;
        const metadataKey = condition.statusMetadataEquals.metadataKey;
        const expectedValue = condition.statusMetadataEquals.value;
        if (!statusId || !metadataKey) return false;
        const status = Array.isArray(scopedState.statuses)
            ? scopedState.statuses.find(
                  (entry) => entry?.id === statusId && (Number(entry?.remainingTurns) || 0) > 0
              )
            : null;
        if (!status || status?.metadata?.[metadataKey] !== expectedValue) return false;
    }
    const scopedUnit = scope === 'target' ? targetUnit : actorUnit;
    const sourceCurrentHpAtMost = Number(condition?.sourceCurrentHpAtMost);
    if (Number.isFinite(sourceCurrentHpAtMost)) {
        const currentHp = Math.max(0, Number(scopedUnit?.hp) || 0);
        if (currentHp > sourceCurrentHpAtMost) return false;
    }
    const sourceCurrentHpAtLeast = Number(condition?.sourceCurrentHpAtLeast);
    if (Number.isFinite(sourceCurrentHpAtLeast)) {
        const currentHp = Math.max(0, Number(scopedUnit?.hp) || 0);
        if (currentHp < sourceCurrentHpAtLeast) return false;
    }
    if (scope === 'self' && condition?.sourceSkillUsesAtLeast && typeof condition.sourceSkillUsesAtLeast === 'object') {
        const skillId = condition.sourceSkillUsesAtLeast.skillId;
        const minValue = Math.max(0, Number(condition.sourceSkillUsesAtLeast.value) || 0);
        if (!skillId || getSkillUseCount(actorState, skillId) < minValue) return false;
    }
    if (scope === 'self' && condition?.sourceSkillUsesAtMost && typeof condition.sourceSkillUsesAtMost === 'object') {
        const skillId = condition.sourceSkillUsesAtMost.skillId;
        const maxValue = Math.max(0, Number(condition.sourceSkillUsesAtMost.value) || 0);
        if (!skillId || getSkillUseCount(actorState, skillId) > maxValue) return false;
    }
    return true;
};

const isConditionalDamageOverrideOnly = (condition) => {
    if (!condition || typeof condition !== 'object') return false;
    if (condition.requireMatch === true) return false;
    if (!Number.isFinite(condition?.conditionalAmount)) return false;
    if (Array.isArray(condition.all)) {
        return condition.all.every((entry) => isConditionalDamageOverrideOnly({
            ...(entry || {}),
            conditionalAmount: condition.conditionalAmount,
        }));
    }
    const recognizedKeys = new Set([
        'statusId',
        'statusIdsAny',
        'missingStatusId',
        'scope',
        'conditionalAmount',
        'consumeOnMatch',
    ]);
    return Object.keys(condition).every((key) => recognizedKeys.has(key));
};

const chooseRandomOption = (options = [], excludeValue = undefined) => {
    const pool = Array.isArray(options)
        ? options.filter((entry) => entry !== undefined && entry !== null && entry !== excludeValue)
        : [];
    if (!pool.length) return excludeValue;
    return pool[Math.floor(Math.random() * pool.length)];
};

// Tower matches let augments adjust or cancel a status as it is applied (stun duration,
// stun prevention, duration extensions).
const applyStatus = (args = {}) => {
    if (args?.targetState && args?.metadata) {
        const promoted = promotePartialStunForTarget(args.targetState, args.statusId, args.metadata);
        if (promoted !== args.metadata) args = { ...args, metadata: promoted };
    }
    const tower = towerHooksFor(activeResolution?.match);
    if (tower?.onStatusApply && args?.targetState && args?.statusId) {
        const next = tower.onStatusApply({ match: activeResolution.match, args });
        if (!next) return undefined;
        const result = applyStatusCore(next);
        noteInvulnerabilityGained(next);
        noteCooldownsFrozen(next);
        noteMissionAntiHeal(next);
        return result;
    }
    const result = applyStatusCore(args);
    noteInvulnerabilityGained(args);
    noteCooldownsFrozen(args);
    noteMissionAntiHeal(args);
    return result;
};

// Character Rules 'cooldownIncreased': an enemy froze ("paralyzed") this unit's cooldowns.
const noteCooldownsFrozen = ({ targetState, statusId, metadata, sourceUsername, sourceSlot } = {}) => {
    const match = activeResolution?.match;
    if (!match?.board || !targetState || !metadata?.freezeCooldowns || !sourceUsername) return;
    if (!hasStatus(targetState, statusId)) return;
    const targetTeam = Object.keys(match.board).find((username) =>
        (match.board[username] || []).some((unit) => unit?.state === targetState));
    if (!targetTeam || targetTeam === sourceUsername) return;
    fireSuccessEvent(match, 'cooldownIncreased', { actorUsername: sourceUsername, actorSlot: sourceSlot, amount: 1, frozen: true });
};

// Character Rules 'becomesInvulnerable': a status that grants invulnerability actually landed and
// works (nothing on the unit says it cannot become invulnerable).
const grantsInvulnerability = (metadata) => Boolean(metadata?.invulnerable) ||
    Boolean(metadata?.invulnerableToNonStrategicSkills) ||
    (Array.isArray(metadata?.invulnerableToSkillClasses) && metadata.invulnerableToSkillClasses.length > 0);
const noteInvulnerabilityGained = ({ targetState, statusId, metadata } = {}) => {
    const match = activeResolution?.match;
    if (!match?.board || !targetState || !grantsInvulnerability(metadata)) return;
    if (!hasStatus(targetState, statusId) || hasStatusMetadataFlag(targetState, 'cannotBecomeInvulnerable')) return;
    for (const [username, units] of Object.entries(match.board)) {
        const slot = (Array.isArray(units) ? units : []).findIndex((unit) => unit?.state === targetState);
        if (slot >= 0) {
            if (units[slot].alive !== false) fireSuccessEvent(match, 'becomesInvulnerable', { actorUsername: username, actorSlot: slot });
            return;
        }
    }
};

// The unit a state belongs to, in the match being resolved (null outside a resolution).
const findUnitForState = (targetState) => {
    const board = activeResolution?.match?.board;
    if (!board || !targetState) return null;
    for (const units of Object.values(board)) {
        const found = (Array.isArray(units) ? units : []).find((unit) => unit?.state === targetState);
        if (found) return found;
    }
    return null;
};

// Settings worked out from the holder at the moment a status lands:
//   scaleFromHolderStatusMetadata { statusId, metadataKey, multiplier, targetKeys }: adds counter x
//     multiplier, read from one of the holder's own statuses, to these settings ("25 destructible
//     defense, plus 10 for each Sand Claw stack they carry"). If that leaves every one of them at 0
//     or less, the status is not placed at all (an ally with no stacks gets no empty defense).
//   destructibleDefenseFromHolderHealth: the destructible defense equals the holder's current health.
// Returns the metadata to place, or null to place nothing.
const resolveHolderScaledMetadata = ({ metadata, targetState, targetUnit }) => {
    if (!metadata || typeof metadata !== 'object') return metadata;
    const scale = metadata.scaleFromHolderStatusMetadata;
    const fromHealth = Boolean(metadata.destructibleDefenseFromHolderHealth);
    if (!(scale && typeof scale === 'object') && !fromHealth) return metadata;
    // Worked out once: the placed status keeps the resulting numbers, not the instructions.
    const { scaleFromHolderStatusMetadata: _scale, destructibleDefenseFromHolderHealth: _fromHealth, ...next } = metadata;
    if (scale && typeof scale === 'object') {
        const keys = (Array.isArray(scale.targetKeys) ? scale.targetKeys : []).filter((key) => typeof key === 'string' && key);
        const counter = (targetState?.statuses || []).find((entry) =>
            entry?.id === scale.statusId && (Number(entry?.remainingTurns) || 0) > 0);
        const value = Math.max(0, Number(counter?.metadata?.[scale.metadataKey]) || 0) * (Number(scale.multiplier) || 0);
        keys.forEach((key) => { next[key] = (Number(next[key]) || 0) + value; });
        if (keys.length && keys.every((key) => !(Number(next[key]) > 0))) return null;
    }
    if (fromHealth) {
        const unit = targetUnit || findUnitForState(targetState);
        const health = Math.max(0, Number(unit?.hp) || 0);
        if (health <= 0) return null;
        next.destructibleDefensePoints = health;
    }
    return next;
};

const applyStatusCore = ({
    targetState,
    statusId,
    duration,
    sourceSkillId,
    sourceUsername = null,
    sourceSlot = null,
    metadata,
    fresh = false,
    targetUnit = null,
}) => {
    if (!targetState || !statusId) return;
    metadata = resolveHolderScaledMetadata({ metadata, targetState, targetUnit });
    if (!metadata) return;
    if (metadata?.cannotUseSkills && getStatusMetadataTotals(targetState).stunImmune) {
        return;
    }
    if (metadata?.harmful && !metadata.fromPassive && ignoresNonDamageEffectsFrom(targetState, sourceUsername)) {
        metadata = toDamageOnlyStatusMetadata(metadata);
        if (!metadata) return;
    }
    if (metadata?.ignoreHarmfulNonDamageEffects) {
        ignoreExistingEnemyNonDamageStatuses(targetState, sourceUsername);
    }
    // Stuns from a unit with outgoingStunDurationReduction last fewer turns, and may not land.
    const resolutionMatch = activeResolution?.match;
    const stunSourceUnit = resolutionMatch && metadata?.harmful && isStunStatusMetadata(statusId, metadata) &&
        sourceUsername && Number.isInteger(sourceSlot)
        ? resolutionMatch.board?.[sourceUsername]?.[sourceSlot] || null
        : null;
    if (stunSourceUnit) {
        noteOutgoingControlEffectUse({ match: resolutionMatch, sourceUsername, sourceSlot });
        const stunReduction = sumActiveStatusMetadata(
            ensureUnitStateShape(stunSourceUnit), 'outgoingStunDurationReduction', stunSourceUnit);
        if (stunReduction > 0 && Math.max(0, Number(duration) || 0) < 99) {
            duration = Math.max(0, Number(duration) || 0) - stunReduction;
            if (duration <= 0) return;
        }
    }
    // Units with ignoresPartialStuns (Inner Sakura) shrug off stuns that only lock some skills.
    if (metadata?.harmful && isPartialStunMetadata(statusId, metadata) && !metadata?.cannotIgnoreStuns &&
        hasStatusMetadataFlag(targetState, 'ignoresPartialStuns') &&
        !hasStatusMetadataFlag(targetState, 'cannotIgnoreStuns')) {
        return;
    }
    if (stunSourceUnit) {
        recordEnemyStunner({ match: resolutionMatch, targetState, sourceUsername, sourceSlot, statusId, metadata });
    }
    metadata = convertStunToCostForTarget(targetState, statusId, metadata);
    const applyStackDerivedNumericKeys = (nextMetadata) => {
        if (!nextMetadata || typeof nextMetadata !== 'object') return nextMetadata;
        const stackKey =
            typeof nextMetadata?.stackMetadataKey === 'string' && nextMetadata.stackMetadataKey
                ? nextMetadata.stackMetadataKey
                : '';
        const derivedConfig =
            nextMetadata?.stackDerivedNumericKeys && typeof nextMetadata.stackDerivedNumericKeys === 'object'
                ? nextMetadata.stackDerivedNumericKeys
                : null;
        if (!stackKey || !derivedConfig) return nextMetadata;
        const stackValue = Math.max(0, Number(nextMetadata?.[stackKey]) || 0);
        const updated = { ...(nextMetadata || {}) };
        Object.entries(derivedConfig).forEach(([key, multiplier]) => {
            if (!key) return;
            updated[key] = stackValue * (Number(multiplier) || 0);
        });
        return updated;
    };
    const normalizedDuration = Math.max(0, Number(duration) || 0);
    const existing = targetState.statuses.find((status) => status?.id === statusId);
    if (existing) {
        existing.remainingTurns = Math.max(existing.remainingTurns || 0, normalizedDuration);
        // A skill that adjusts a passive (Sand Sphere spending Sand Flow) doesn't make the passive
        // its own: the passive keeps no source skill, so it keeps its own icon and tooltip.
        if (existing?.metadata?.passive !== true) existing.sourceSkillId = sourceSkillId || existing.sourceSkillId;
        existing.sourceUsername = sourceUsername || existing.sourceUsername || null;
        existing.sourceSlot = Number.isInteger(sourceSlot) ? sourceSlot : existing.sourceSlot ?? null;
        if (Boolean(metadata?.stackable) || Boolean(existing?.metadata?.stackable)) {
            const maxStacks = Math.max(1, Number(metadata?.maxStacks || existing?.metadata?.maxStacks) || 99);
            existing.stacks = Math.min(maxStacks, (Number(existing.stacks) || 1) + 1);
        }
        let nextMetadata = { ...(existing.metadata || {}), ...(metadata || {}) };
        if (existing.stacks) {
            nextMetadata.stacks = existing.stacks;
        }
        const mergeNumericAddKeys = Array.isArray(metadata?.mergeNumericAddKeys)
            ? metadata.mergeNumericAddKeys.filter((key) => typeof key === 'string' && key)
            : [];
        mergeNumericAddKeys.forEach((key) => {
            const previousValue = Number(existing?.metadata?.[key]) || 0;
            const incomingValue = Number(metadata?.[key]) || 0;
            nextMetadata[key] = previousValue + incomingValue;
        });
        if (typeof metadata?.stackMetadataKey === 'string' && metadata.stackMetadataKey) {
            const stackKey = metadata.stackMetadataKey;
            const delta = Number(metadata?.stackDelta) || 0;
            const cap = Math.max(1, Number(metadata?.stackMax) || 1);
            const previous = Math.max(0, Number(existing?.metadata?.[stackKey]) || 0);
            nextMetadata[stackKey] = Math.min(cap, Math.max(0, previous + delta));
        }
        nextMetadata = applyStackDerivedNumericKeys(nextMetadata);
        if (typeof metadata?.tooltipTextTemplate === 'string' && metadata.tooltipTextTemplate) {
            nextMetadata.tooltipText = renderTooltipTemplate(metadata.tooltipTextTemplate, nextMetadata);
        }
        const prevBonuses =
            existing?.metadata?.skillDamageBonuses &&
            typeof existing.metadata.skillDamageBonuses === 'object'
                ? existing.metadata.skillDamageBonuses
                : null;
        const incomingBonuses =
            metadata?.skillDamageBonuses && typeof metadata.skillDamageBonuses === 'object'
                ? metadata.skillDamageBonuses
                : null;
        if (prevBonuses || incomingBonuses) {
            if (metadata?.mergeSkillDamageBonuses && !metadata?.replaceSkillDamageBonuses) {
                const mergedBonuses = { ...(prevBonuses || {}) };
                Object.entries(incomingBonuses || {}).forEach(([skillId, value]) => {
                    mergedBonuses[skillId] = (Number(mergedBonuses[skillId]) || 0) + (Number(value) || 0);
                });
                nextMetadata.skillDamageBonuses = mergedBonuses;
            } else {
                nextMetadata.skillDamageBonuses = { ...(incomingBonuses || {}) };
            }
        }
        const mergeObjectNumericAddKeys = Array.isArray(metadata?.mergeObjectNumericAddKeys)
            ? metadata.mergeObjectNumericAddKeys.filter((key) => typeof key === 'string' && key)
            : [];
        mergeObjectNumericAddKeys.forEach((key) => {
            const previousObject =
                existing?.metadata?.[key] && typeof existing.metadata[key] === 'object' ? existing.metadata[key] : {};
            const incomingObject = metadata?.[key] && typeof metadata[key] === 'object' ? metadata[key] : {};
            const mergedObject = { ...previousObject };
            Object.entries(incomingObject).forEach(([entryKey, value]) => {
                mergedObject[entryKey] = (Number(mergedObject[entryKey]) || 0) + (Number(value) || 0);
            });
            nextMetadata[key] = mergedObject;
        });
        existing.metadata = nextMetadata;
        existing.fresh = Boolean(fresh);
        const applyStatusAtStack = nextMetadata?.applyStatusAtStack;
        if (applyStatusAtStack && typeof applyStatusAtStack === 'object') {
            const stackKey =
                typeof applyStatusAtStack.metadataKey === 'string' && applyStatusAtStack.metadataKey
                    ? applyStatusAtStack.metadataKey
                    : '';
            const stackValue = Math.max(0, Number(nextMetadata?.[stackKey]) || 0);
            const threshold = Math.max(1, Number(applyStatusAtStack.value) || 1);
            if (stackKey && stackValue >= threshold && applyStatusAtStack.statusId) {
                applyStatus({
                    targetState,
                    statusId: applyStatusAtStack.statusId,
                    duration: applyStatusAtStack.duration,
                    sourceSkillId: sourceSkillId || null,
                    sourceUsername: sourceUsername || null,
                    sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
                    metadata: applyStatusAtStack.metadata || {},
                    fresh: false,
                });
            }
        }
        if (Number(nextMetadata?.stunsBecomeRandomCost) > 0) convertExistingStunsToCost(targetState);
        refreshDerivedStatusTooltips(targetState);
        return;
    }
    let createdMetadata =
        typeof metadata?.stackMetadataKey === 'string' &&
        metadata.stackMetadataKey &&
        typeof metadata?.tooltipTextTemplate === 'string' &&
        metadata.tooltipTextTemplate
            ? {
                  ...(metadata || {}),
              }
            : metadata || {};
    if (typeof metadata?.stackMetadataKey === 'string' && metadata.stackMetadataKey) {
        const stackKey = metadata.stackMetadataKey;
        const cap = Math.max(1, Number(metadata?.stackMax) || 1);
        const initialFromMetadata = Number(metadata?.[stackKey]);
        const initialFromDelta = Number(metadata?.stackDelta);
        const fallbackInitial = Number.isFinite(initialFromDelta) ? initialFromDelta : 1;
        const normalizedInitial = Number.isFinite(initialFromMetadata) ? initialFromMetadata : fallbackInitial;
        createdMetadata = {
            ...(createdMetadata || {}),
            [stackKey]: Math.min(cap, Math.max(0, normalizedInitial)),
        };
    }
    createdMetadata = applyStackDerivedNumericKeys(createdMetadata);
    const randomizeOnApplyConfig =
        createdMetadata?.randomizeMetadataKeyFromOptions &&
        typeof createdMetadata.randomizeMetadataKeyFromOptions === 'object'
            ? createdMetadata.randomizeMetadataKeyFromOptions
            : null;
    if (randomizeOnApplyConfig) {
        const metadataKey =
            typeof randomizeOnApplyConfig.metadataKey === 'string' && randomizeOnApplyConfig.metadataKey
                ? randomizeOnApplyConfig.metadataKey
                : '';
        const options = Array.isArray(randomizeOnApplyConfig.options)
            ? randomizeOnApplyConfig.options
            : Array.isArray(randomizeOnApplyConfig.values)
            ? randomizeOnApplyConfig.values
            : [];
        if (metadataKey && options.length > 0) {
            const currentValue = createdMetadata?.[metadataKey];
            const chosenValue = chooseRandomOption(
                options.filter((entry) => !Boolean(randomizeOnApplyConfig.excludeCurrentValue) || entry !== currentValue),
                currentValue
            );
            createdMetadata[metadataKey] = chosenValue;
        }
    }
    if (typeof metadata?.tooltipTextTemplate === 'string' && metadata.tooltipTextTemplate) {
        createdMetadata.tooltipText = renderTooltipTemplate(metadata.tooltipTextTemplate, createdMetadata);
    }
    const createdStatus = {
        id: statusId,
        remainingTurns: normalizedDuration,
        sourceSkillId: sourceSkillId || null,
        sourceUsername: sourceUsername || null,
        sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
        metadata: createdMetadata,
        fresh: Boolean(fresh),
    };
    targetState.statuses.push(createdStatus);
    const removeStatusIdsOnApply = Array.isArray(createdStatus?.metadata?.removeStatusIdsOnApply)
        ? createdStatus.metadata.removeStatusIdsOnApply.filter((id) => typeof id === 'string' && id)
        : [];
    if (removeStatusIdsOnApply.length > 0) {
        targetState.statuses = targetState.statuses.filter(
            (status) => !removeStatusIdsOnApply.includes(status?.id)
        );
    }
    const applyStatusAtStack = createdStatus?.metadata?.applyStatusAtStack;
    if (applyStatusAtStack && typeof applyStatusAtStack === 'object') {
        const stackKey =
            typeof applyStatusAtStack.metadataKey === 'string' && applyStatusAtStack.metadataKey
                ? applyStatusAtStack.metadataKey
                : '';
        const stackValue = Math.max(0, Number(createdStatus?.metadata?.[stackKey]) || 0);
        const threshold = Math.max(1, Number(applyStatusAtStack.value) || 1);
        if (stackKey && stackValue >= threshold && applyStatusAtStack.statusId) {
            applyStatus({
                targetState,
                statusId: applyStatusAtStack.statusId,
                duration: applyStatusAtStack.duration,
                sourceSkillId: sourceSkillId || null,
                sourceUsername: sourceUsername || null,
                sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
                metadata: applyStatusAtStack.metadata || {},
                fresh: false,
            });
        }
    }
    if (Number(createdStatus.metadata?.stunsBecomeRandomCost) > 0) convertExistingStunsToCost(targetState);
    refreshDerivedStatusTooltips(targetState);
};

const updateTeamPassiveAwakenings = ({ match, username, ownerTurnEnded = false }) => {
    const units = Array.isArray(match?.board?.[username]) ? match.board[username] : [];
    units.forEach((unit, slot) => {
        if (!unit || unit.alive === false) return;
        const state = ensureUnitStateShape(unit);
        const passive = state.statuses.find((status) =>
            status?.metadata?.passive === true && status?.metadata?.awakening?.statusId &&
            (Number(status.remainingTurns) || 0) > 0);
        const awakening = passive?.metadata?.awakening;
        if (!awakening || hasStatus(state, awakening.statusId)) return;
        if (ownerTurnEnded) {
            passive.metadata._awakeningOwnerTurns =
                Math.max(0, Number(passive.metadata._awakeningOwnerTurns) || 0) + 1;
        }
        const turnsReady = Math.max(0, Number(awakening.afterOwnerTurns) || 0) > 0 &&
            passive.metadata._awakeningOwnerTurns >= awakening.afterOwnerTurns;
        const allyHpBelow = Math.max(0, Number(awakening.allyHpBelow) || 0);
        const allyReady = allyHpBelow > 0 && units.some((ally, allySlot) =>
            allySlot !== slot && ally && Number(ally.hp) < allyHpBelow);
        // Quest-style awakening: counts every skill this unit has used this match.
        const skillUsesRequired = Math.max(0, Number(awakening.afterOwnerSkillUses) || 0);
        const skillUses = Math.max(0, Number(state.totalSkillUseCount) || 0) +
            Math.max(0, Number(passive.metadata.awakeningBonusProgress) || 0);
        if (skillUsesRequired > 0) {
            passive.metadata.awakeningSkillUses = Math.min(skillUses, skillUsesRequired);
            if (typeof passive.metadata.tooltipTextTemplate === 'string' && passive.metadata.tooltipTextTemplate) {
                passive.metadata.tooltipText =
                    renderTooltipTemplate(passive.metadata.tooltipTextTemplate, passive.metadata);
            }
        }
        const skillUsesReady = skillUsesRequired > 0 && skillUses >= skillUsesRequired;
        if (!turnsReady && !allyReady && !skillUsesReady) return;
        grantPassiveAwakening({ state, passive, username, slot, match });
    });
    // Character Rules: "when health drops below" is checked at the same moments as awakenings
    // (after damage to this team, and at the end of its turns).
    if (match?.board) ruleRunner().fireBoard({ match, event: 'healthBelow', usernames: [username] });
};

// Quest goal afterTeamStuns (Tayuya's Cursed Seal): each enemy a skill of this team stuns counts
// once toward every living teammate's quest, however many stun statuses that skill places on them
// (stunKey names one skill use on one enemy). Progress shows as {awakeningTeamStuns}.
const countTeamStunForQuests = ({ match, username, stunKey = '' }) => {
    const units = Array.isArray(match?.board?.[username]) ? match.board[username] : [];
    units.forEach((unit, slot) => {
        if (!unit || unit.alive === false) return;
        const state = ensureUnitStateShape(unit);
        const passive = state.statuses.find((status) =>
            status?.metadata?.passive === true && Number(status?.metadata?.awakening?.afterTeamStuns) > 0 &&
            (Number(status.remainingTurns) || 0) > 0);
        const awakening = passive?.metadata?.awakening;
        if (!awakening || hasStatus(state, awakening.statusId)) return;
        // Stuns already counted this turn (kept for the current turn only).
        const turn = String(Number(match.economy?.turnCounts?.[username]) || 0);
        const counted = passive.metadata._teamStunsCounted?.turn === turn ? passive.metadata._teamStunsCounted.keys : [];
        if (stunKey && counted.includes(stunKey)) return;
        passive.metadata._teamStunsCounted = { turn, keys: stunKey ? [...counted, stunKey] : counted };
        const required = Math.max(0, Number(awakening.afterTeamStuns) || 0);
        const stuns = Math.min(required, Math.max(0, Number(passive.metadata.awakeningTeamStuns) || 0) + 1);
        passive.metadata.awakeningTeamStuns = stuns;
        if (typeof passive.metadata.tooltipTextTemplate === 'string' && passive.metadata.tooltipTextTemplate) {
            passive.metadata.tooltipText = renderTooltipTemplate(passive.metadata.tooltipTextTemplate, passive.metadata);
        }
        if (stuns >= required) grantPassiveAwakening({ state, passive, username, slot, match });
    });
};

const grantPassiveAwakening = ({ state, passive, username, slot, match = null }) => {
    const awakening = passive?.metadata?.awakening;
    if (!awakening?.statusId || hasStatus(state, awakening.statusId)) return;
    // An event-driven quest shows its goal as complete once it is done.
    if (Number(awakening.progressGoal) > 0) passive.metadata.awakeningProgress = Number(awakening.progressGoal);
    applyStatus({
        targetState: state, statusId: awakening.statusId, duration: 99,
        sourceUsername: username, sourceSlot: slot,
        // passiveAwakening lets the client show this under the passive's own icon; 'merged'
        // means the passive's completed text already describes it, so it adds no tooltip row.
        metadata: { helpful: true, permanent: true, statusIcon: passive.metadata.statusIcon || '',
            sourceSkillName: passive.metadata.sourceSkillName || '',
            ...(awakening.metadata || {}),
            passiveAwakening: awakening.completedTooltipText ? 'merged' : true }, fresh: false,
    });
    (Array.isArray(awakening.clearCooldownSkillIds) ? awakening.clearCooldownSkillIds : [])
        .forEach((skillId) => {
            if (typeof skillId === 'string' && skillId) delete state.cooldowns[skillId];
        });
    // Optional: the passive's own tooltip switches from quest progress to a completed note.
    if (typeof awakening.completedTooltipText === 'string' && awakening.completedTooltipText) {
        passive.metadata.tooltipTextTemplate = null;
        passive.metadata.tooltipText = awakening.completedTooltipText;
    }
    // Character Rules: "when the quest is completed" (e.g. lift a lock the quest was holding).
    const board = match?.board || activeResolution?.match?.board || null;
    if (board && Number.isInteger(slot)) {
        ruleRunner().fireUnit({ match: match || activeResolution.match, event: 'questCompleted', username, slot });
    }
};

const applyExpireReplacementStatus = ({
    pendingExpireStatuses,
    sourceStatus,
    replacement,
}) => {
    if (!replacement || typeof replacement !== 'object' || !replacement.statusId) return;
    const inheritSourceMetadata = Boolean(
        replacement?.inheritSourceMetadata || replacement?.metadata?.inheritSourceMetadata
    );
    const sourceMetadata =
        sourceStatus?.metadata && typeof sourceStatus.metadata === 'object' ? sourceStatus.metadata : {};
    const replacementMetadata = {
        ...(inheritSourceMetadata ? sourceMetadata : {}),
        ...(replacement.metadata || {}),
    };
    delete replacementMetadata.inheritSourceMetadata;
    applyStatus({
        targetState: { statuses: pendingExpireStatuses },
        statusId: replacement.statusId,
        duration: replacement.duration,
        sourceSkillId:
            typeof replacement.sourceSkillId === 'string' && replacement.sourceSkillId
                ? replacement.sourceSkillId
                : sourceStatus?.sourceSkillId || null,
        sourceUsername:
            typeof replacement.sourceUsername === 'string' && replacement.sourceUsername
                ? replacement.sourceUsername
                : sourceStatus?.sourceUsername || null,
        sourceSlot: Number.isInteger(replacement.sourceSlot)
            ? replacement.sourceSlot
            : Number.isInteger(sourceStatus?.sourceSlot)
            ? sourceStatus.sourceSlot
            : null,
        metadata: replacementMetadata,
        fresh: false,
    });
};

const refreshStatusOnTeam = ({ match, username, statusId, duration }) => {
    if (!match || !username || !statusId) return;
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    const normalizedDuration = Math.max(0, Number(duration) || 0);
    units.forEach((unit) => {
        if (!unit || unit.alive === false) return;
        const state = ensureUnitStateShape(unit);
        const statuses = Array.isArray(state.statuses) ? state.statuses : [];
        statuses.forEach((status) => {
            if (status?.id !== statusId) return;
            if ((Number(status?.remainingTurns) || 0) <= 0) return;
            status.remainingTurns = normalizedDuration;
        });
    });
};

const normalizeTargetSelection = (selection) => {
    const arr = Array.isArray(selection) ? selection : selection ? [selection] : [];
    return arr
        .map((target) => ({
            username: target?.username,
            slot: Number.parseInt(target?.slot, 10),
        }))
        .filter((target) => target.username && Number.isInteger(target.slot) && target.slot >= 0);
};

const setUnitHpFromSnapshot = (unit, snapshotKey) => {
    if (!unit || !snapshotKey) return false;
    const state = ensureUnitStateShape(unit);
    const snapshots = state?.snapshots && typeof state.snapshots === 'object' ? state.snapshots : {};
    const snapshotValue = Number(snapshots[snapshotKey]);
    if (!Number.isFinite(snapshotValue)) return false;
    unit.hp = Math.max(0, snapshotValue);
    unit.alive = unit.hp > 0;
    return true;
};

const resolveScalarEffectAmount = ({ effect, actorUnit, targetUnit = null }) => {
    let amount = Number(effect?.amount) || 0;
    if (Boolean(effect?.metadata?.amountFromSourceCurrentHp)) {
        amount += Math.max(0, Number(actorUnit?.hp) || 0);
    }
    if (Boolean(effect?.metadata?.amountFromSourceMissingHp)) {
        amount += Math.max(0, getUnitMaxHp(actorUnit) - Math.max(0, Number(actorUnit?.hp) || 0));
    }
    if (Number.isFinite(effect?.metadata?.amountPerSourceMissingHpStep)) {
        const step = Math.max(1, Number(effect?.metadata?.sourceMissingHpStep) || 1);
        const missingHp = Math.max(0, getUnitMaxHp(actorUnit) - Math.max(0, Number(actorUnit?.hp) || 0));
        amount +=
            Math.floor(missingHp / step) *
            Math.max(0, Number(effect.metadata.amountPerSourceMissingHpStep) || 0);
    }
    if (Boolean(effect?.metadata?.amountFromTargetCurrentHp)) {
        amount += Math.max(0, Number(targetUnit?.hp) || 0);
    }
    return Math.max(0, amount);
};

const getOutgoingDamageCap = (actorState, actorUnit = null) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    let cap = null;
    statuses.forEach((status) => {
        if (!isStatusActiveForMetadata(status, actorUnit)) return;
        const nextCap = Number(status?.metadata?.maxDamageOutput);
        if (!Number.isFinite(nextCap) || nextCap < 0) return;
        cap = cap === null ? nextCap : Math.min(cap, nextCap);
    });
    return cap;
};

const resolveEffectDamageAmount = ({ effect, actorState, actorUnit, targetState, targetUnit = null, skillClasses = [] }) => {
    let amount = Number(effect?.amount) || 0;
    if (isUnitStunned(targetState, targetUnit)) {
        amount += Math.max(0, Number(effect?.metadata?.bonusDamageIfTargetStunned) || 0);
    }
    const effectiveSkillClasses = Array.isArray(skillClasses) ? [...skillClasses] : [];
    if (Boolean(effect?.metadata?.afflictionDamage) && !hasSkillClass(effectiveSkillClasses, 'affliction')) {
        effectiveSkillClasses.push('affliction');
    }
    const afflictionDamage =
        hasSkillClass(effectiveSkillClasses, 'affliction') || Boolean(effect?.metadata?.afflictionDamage);
    const sourceTotals = getStatusMetadataTotals(actorState);
    const classScopedSourceTotals = getSourceClassScopedDamageModifiers(actorState, effectiveSkillClasses);
    amount += (Number(sourceTotals.damageBonusFlat) || 0) - (Number(sourceTotals.damageDebuffFlat) || 0);
    amount +=
        (Number(classScopedSourceTotals.damageBonusFlat) || 0) -
        (Number(classScopedSourceTotals.damageDebuffFlat) || 0);
    if (!afflictionDamage && !Boolean(effect?.metadata?.ignoreSourceNonAfflictionDamageBonus)) {
        amount +=
            (Number(sourceTotals.nonAfflictionDamageBonusFlat) || 0) -
            (Number(sourceTotals.nonAfflictionDamageDebuffFlat) || 0);
        amount +=
            (Number(classScopedSourceTotals.nonAfflictionDamageBonusFlat) || 0) -
            (Number(classScopedSourceTotals.nonAfflictionDamageDebuffFlat) || 0);
    }
    const applyStackBonus = (currentAmount) => {
        let nextAmount = currentAmount;
        const stackBonus = effect?.metadata?.bonusPerStatusMetadata;
        if (!stackBonus || typeof stackBonus !== 'object') return nextAmount;
        const statusId = stackBonus.statusId;
        const metadataKey = stackBonus.metadataKey;
        const multiplier = Number(stackBonus.multiplier) || 0;
        if (!statusId || !metadataKey || multiplier === 0) return nextAmount;
        const scope = stackBonus.scope === 'self' ? 'self' : 'target';
        const scopedState = scope === 'self' ? actorState : targetState;
        const scopedStatus = Array.isArray(scopedState?.statuses)
            ? scopedState.statuses.find(
                  (status) => status?.id === statusId && (Number(status?.remainingTurns) || 0) > 0
              )
            : null;
        const value = Math.max(0, Number(scopedStatus?.metadata?.[metadataKey]) || 0);
        nextAmount += value * multiplier;
        if (Boolean(stackBonus.consumeStacks) && scopedStatus) {
            changeStatusMetadataStack(scopedStatus, metadataKey, -value);
        }
        if (Boolean(stackBonus.consumeStatus) && scopedStatus) {
            consumeStatus(scopedState, statusId);
        }
        return nextAmount;
    };
    const condition = effect?.condition;
    if (!condition || !condition.statusId) {
        let resolvedAmount = applyStackBonus(amount);
        if (condition?.missingStatusId && hasStatus(targetState, condition.missingStatusId)) {
            resolvedAmount = applyStackBonus(amount);
        }
        if (Boolean(effect?.metadata?.amountFromSourceMissingHp)) {
            const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
            resolvedAmount += Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
        }
        if (Boolean(effect?.metadata?.amountFromSourceCurrentHp)) {
            resolvedAmount += Math.max(0, Number(actorUnit?.hp) || 0);
        }
        const unconditionalMissingHpStep = Math.max(0, Number(effect?.metadata?.amountFromSourceMissingHpStep) || 0);
        const unconditionalMissingHpDivisor = Math.max(1, Number(effect?.metadata?.amountFromSourceMissingHpDivisor) || 0);
        if (unconditionalMissingHpStep > 0 && unconditionalMissingHpDivisor > 0) {
            const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
            const missingHp = Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
            resolvedAmount += Math.floor(missingHp / unconditionalMissingHpDivisor) * unconditionalMissingHpStep;
        }
        const unconditionalTargetMissingHpStep = Math.max(0, Number(effect?.metadata?.amountFromTargetMissingHpStep) || 0);
        const unconditionalTargetMissingHpDivisor = Math.max(1, Number(effect?.metadata?.amountFromTargetMissingHpDivisor) || 0);
        if (unconditionalTargetMissingHpStep > 0 && unconditionalTargetMissingHpDivisor > 0) {
            const targetCurrentHp = Math.max(0, Number(targetUnit?.hp) || 0);
            const targetMissingHp = Math.max(0, getUnitMaxHp(targetUnit) - targetCurrentHp);
            resolvedAmount +=
                Math.floor(targetMissingHp / unconditionalTargetMissingHpDivisor) * unconditionalTargetMissingHpStep;
        }
        if (Number.isFinite(effect?.metadata?.amountPerCrowStackOnTarget)) {
            const crowStatus = (targetState?.statuses || []).find(s => s.id === 'young_itachi_crow_stack' || s.metadata?.addCrowStackOnHarmfulSkillUse);
            const crowStacks = Math.max(0, Number(crowStatus?.stacks) || (crowStatus ? 1 : 0));
            resolvedAmount += Math.max(0, Number(effect.metadata.amountPerCrowStackOnTarget) * crowStacks);
        }
        const outgoingCap = getOutgoingDamageCap(actorState, actorUnit);
        return outgoingCap === null ? resolvedAmount : Math.min(resolvedAmount, outgoingCap);
    }
    const scope = condition.scope === 'target' ? 'target' : 'self';
    const scopedState = scope === 'target' ? targetState : actorState;
    if (!hasStatus(scopedState, condition.statusId)) {
        let resolvedAmount = applyStackBonus(amount);
        if (Boolean(effect?.metadata?.amountFromSourceMissingHp)) {
            const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
            resolvedAmount += Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
        }
        if (Boolean(effect?.metadata?.amountFromSourceCurrentHp)) {
            resolvedAmount += Math.max(0, Number(actorUnit?.hp) || 0);
        }
        return resolvedAmount;
    }
    if (Number.isFinite(condition.conditionalAmount)) {
        amount = Number(condition.conditionalAmount) || amount;
    }
    if (condition.consumeOnMatch) {
        consumeStatus(scopedState, condition.statusId);
    }
    let resolvedAmount = applyStackBonus(amount);
    if (Boolean(effect?.metadata?.amountFromSourceMissingHp)) {
        const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
        resolvedAmount += Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
    }
    if (Boolean(effect?.metadata?.amountFromSourceCurrentHp)) {
        resolvedAmount += Math.max(0, Number(actorUnit?.hp) || 0);
    }
    const missingHpStep = Math.max(0, Number(effect?.metadata?.amountFromSourceMissingHpStep) || 0);
    const missingHpDivisor = Math.max(1, Number(effect?.metadata?.amountFromSourceMissingHpDivisor) || 0);
    if (missingHpStep > 0 && missingHpDivisor > 0) {
        const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
        const missingHp = Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
        resolvedAmount += Math.floor(missingHp / missingHpDivisor) * missingHpStep;
    }
    const outgoingCap = getOutgoingDamageCap(actorState, actorUnit);
    return outgoingCap === null ? resolvedAmount : Math.min(resolvedAmount, outgoingCap);
};

// bonusIfTargetStatus { statusId, amount }: this damage deals `amount` more to a recipient who has
// the status (Yashamaru's Explosive Finale on the enemy who ended Manipulating Attack Blades).
const getTargetStatusDamageBonus = (effect, targetState) => {
    const config = effect?.metadata?.bonusIfTargetStatus;
    if (!config?.statusId) return 0;
    const has = (Array.isArray(targetState?.statuses) ? targetState.statuses : []).some((entry) =>
        entry?.id === config.statusId && (Number(entry?.remainingTurns) || 0) > 0);
    return has ? Math.max(0, Number(config.amount) || 0) : 0;
};

// maxAmount: this damage never deals more than this, whatever raises it ("this skill cannot deal
// more than 25 damage"). The target's own protections still lower it afterwards.
const capEffectDamage = (effect, amount) => {
    const cap = Number(effect?.metadata?.maxAmount);
    return Number.isFinite(cap) && cap >= 0 ? Math.min(amount, cap) : amount;
};

const getTargetBonusDamageFromSource = ({ targetState, sourceCharacterId, sourceSkillId = null, sourceUsername = null, sourceSlot = null, skillClasses = [], afflictionDamage = false }) => {
    if (!targetState || !sourceCharacterId) return 0;
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const metadata = status?.metadata || {};
        const flatBonus = Number(metadata?.bonusDamageFromSourceSkillsFlat) || 0;
        const nonAfflictionBonus = !afflictionDamage ? (Number(metadata?.bonusDamageFromSourceNonAfflictionFlat) || 0) : 0;
        let classBonus = 0;
        const skillClassBonusMap = metadata?.bonusDamageFromSourceSkillClassesAny;
        if (skillClassBonusMap && typeof skillClassBonusMap === 'object' && skillClasses.length > 0) {
            Object.entries(skillClassBonusMap).forEach(([className, amount]) => {
                if (hasSkillClass(skillClasses, className)) {
                    classBonus += Number(amount) || 0;
                }
            });
        }
        const allyNonAfflictionBonus =
            !afflictionDamage &&
            sourceUsername &&
            sourceUsername === status?.sourceUsername &&
            Number.isInteger(sourceSlot) &&
            Number.isInteger(status?.sourceSlot) &&
            sourceSlot !== status.sourceSlot
                ? Number(metadata?.bonusDamageFromSourceAlliesNonAfflictionFlat) || 0
                : 0;
        let bonus = flatBonus + nonAfflictionBonus + classBonus + allyNonAfflictionBonus;
        const perStack = Number(metadata?.bonusDamageFromSourceSkillsPerStack) || 0;
        const stackKey =
            typeof metadata?.bonusDamageFromSourceSkillsPerStackMetadataKey === 'string'
                ? metadata.bonusDamageFromSourceSkillsPerStackMetadataKey
                : '';
        if (perStack > 0 && stackKey) {
            bonus += perStack * Math.max(0, Number(metadata?.[stackKey]) || 0);
        }
        if (bonus <= 0) return sum;
        const requiredCharacterId =
            typeof metadata?.bonusDamageFromSourceCharacterId === 'string'
                ? metadata.bonusDamageFromSourceCharacterId
                : '';
        if (requiredCharacterId && requiredCharacterId !== sourceCharacterId) return sum;
        const requiredSkillIds = Array.isArray(metadata?.bonusDamageAppliesToSkillIds)
            ? metadata.bonusDamageAppliesToSkillIds
            : null;
        if (requiredSkillIds && requiredSkillIds.length > 0) {
            if (
                !sourceSkillId ||
                !requiredSkillIds.some((entry) => typeof entry === 'string' && entry === sourceSkillId)
            ) {
                return sum;
            }
        }
        return sum + bonus;
    }, 0);
};

// There is no Mental class in Naruto-Arena: anything written as "Mental" means Strategic, so the
// older Mental mechanics (non-Mental stuns, Mental guards) apply to Strategic skills.
const normalizeSkillClassName = (value) => {
    const norm = typeof value === 'string' ? value.trim().toLowerCase() : '';
    if (norm === 'energy') return 'chakra';
    if (norm === 'mental') return 'strategic';
    return norm;
};

const hasSkillClass = (skillClasses = [], className = '') => {
    const target = normalizeSkillClassName(className);
    return (
        Array.isArray(skillClasses) &&
        skillClasses.some(
            (entry) => normalizeSkillClassName(entry) === target
        )
    );
};

// A damage effect may set its own damage type (metadata.damageType: 'physical' or 'chakra'). It
// replaces the Physical or Chakra class of the skill (or of the effect's own classes) for that
// damage only, so one skill can deal physical damage to one enemy and chakra damage to another.
const DAMAGE_TYPE_CLASSES = { physical: 'Physical', chakra: 'Chakra' };
const withEffectDamageType = (classes, effect) => {
    const list = Array.isArray(classes) ? classes : [];
    const type = DAMAGE_TYPE_CLASSES[String(effect?.metadata?.damageType || '').trim().toLowerCase()];
    if (!type) return list;
    return [...list.filter((entry) => !['physical', 'chakra'].includes(normalizeSkillClassName(entry))), type];
};

const formatSkillClassLabel = (value = '') => {
    const normalized = normalizeSkillClassName(value);
    if (!normalized) return '';
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
};

const getTargetClassScopedDamageModifiers = (targetState, skillClasses = []) => {
    const totals = { damageTakenBonusFlat: 0 };
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const metadata = status?.metadata || {};
        const classBonusMap =
            metadata?.damageTakenBonusBySkillClass && typeof metadata.damageTakenBonusBySkillClass === 'object'
                ? metadata.damageTakenBonusBySkillClass
                : {};
        let statusBonus = 0;
        Object.entries(classBonusMap).forEach(([className, amount]) => {
            if (!hasSkillClass(skillClasses, className)) return;
            statusBonus = Math.max(statusBonus, Number(amount) || 0);
        });
        totals.damageTakenBonusFlat += statusBonus;
    });
    return totals;
};

const getSourceClassScopedDamageModifiers = (actorState, skillClasses = []) => {
    const totals = {
        damageBonusFlat: 0,
        damageDebuffFlat: 0,
        nonAfflictionDamageBonusFlat: 0,
        nonAfflictionDamageDebuffFlat: 0,
    };
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const metadata = status?.metadata || {};
        const classBonusMap =
            metadata?.damageBonusBySkillClass && typeof metadata.damageBonusBySkillClass === 'object'
                ? metadata.damageBonusBySkillClass
                : {};
        Object.entries(classBonusMap).forEach(([className, amount]) => {
            if (!hasSkillClass(skillClasses, className)) return;
            totals.damageBonusFlat += Number(amount) || 0;
        });
        const classDebuffMap =
            metadata?.damageDebuffBySkillClass && typeof metadata.damageDebuffBySkillClass === 'object'
                ? metadata.damageDebuffBySkillClass
                : {};
        Object.entries(classDebuffMap).forEach(([className, amount]) => {
            if (!hasSkillClass(skillClasses, className)) return;
            totals.damageDebuffFlat += Math.max(0, Number(amount) || 0);
        });
        const classNonAfflictionBonusMap =
            metadata?.nonAfflictionDamageBonusBySkillClass &&
            typeof metadata.nonAfflictionDamageBonusBySkillClass === 'object'
                ? metadata.nonAfflictionDamageBonusBySkillClass
                : {};
        Object.entries(classNonAfflictionBonusMap).forEach(([className, amount]) => {
            if (!hasSkillClass(skillClasses, className)) return;
            totals.nonAfflictionDamageBonusFlat += Number(amount) || 0;
        });
        const classNonAfflictionDebuffMap =
            metadata?.nonAfflictionDamageDebuffBySkillClass &&
            typeof metadata.nonAfflictionDamageDebuffBySkillClass === 'object'
                ? metadata.nonAfflictionDamageDebuffBySkillClass
                : {};
        Object.entries(classNonAfflictionDebuffMap).forEach(([className, amount]) => {
            if (!hasSkillClass(skillClasses, className)) return;
            totals.nonAfflictionDamageDebuffFlat += Math.max(0, Number(amount) || 0);
        });
    });
    return totals;
};

const resolveSkillClassChoiceForCast = ({ skill, queued }) => {
    const options = Array.isArray(skill?.classChoiceOptions)
        ? skill.classChoiceOptions.map(normalizeSkillClassName).filter(Boolean)
        : [];
    if (!options.length) return null;
    const queuedChoice = normalizeSkillClassName(queued?.classChoice);
    if (queuedChoice && options.includes(queuedChoice)) return queuedChoice;
    return options[Math.floor(Math.random() * options.length)];
};

const materializeEffectWithSkillClassChoice = (effect, chosenSkillClass) => {
    if (!effect || !chosenSkillClass) return effect;
    const metadata = effect?.metadata && typeof effect.metadata === 'object' ? { ...effect.metadata } : null;
    let next = effect;
    const placeholders = {
        '{selectedSkillClass}': chosenSkillClass,
        '{selectedSkillClassLabel}': formatSkillClassLabel(chosenSkillClass),
    };
    const replacePlaceholders = (text) => {
        if (typeof text !== 'string') return text;
        return Object.entries(placeholders).reduce((result, [token, value]) => {
            if (!token) return result;
            return result.split(token).join(value);
        }, text);
    };
    if (effect?.useChosenSkillClassForSourceSkillClassesAny) {
        const { useChosenSkillClassForSourceSkillClassesAny, ...rest } = next;
        next = { ...rest, sourceSkillClassesAny: [chosenSkillClass] };
    }
    if (metadata) {
        if (metadata?.useChosenSkillClassForCannotUseSkillClasses) {
            metadata.cannotUseSkillClasses = [chosenSkillClass];
            delete metadata.useChosenSkillClassForCannotUseSkillClasses;
        }
        if (metadata?.useChosenSkillClassForOnOwnerUseSkillClassesAny) {
            metadata.onOwnerUseSkillClassesAny = [chosenSkillClass];
            delete metadata.useChosenSkillClassForOnOwnerUseSkillClassesAny;
        }
        if (metadata?.useChosenSkillClassForDamageDebuffBySkillClass) {
            const amount = Math.max(0, Number(metadata?.chosenSkillClassDamageDebuffAmount) || 0);
            metadata.damageDebuffBySkillClass = { [chosenSkillClass]: amount };
            delete metadata.useChosenSkillClassForDamageDebuffBySkillClass;
            delete metadata.chosenSkillClassDamageDebuffAmount;
        }
        if (typeof metadata.tooltipText === 'string') {
            metadata.tooltipText = replacePlaceholders(metadata.tooltipText);
        }
        next = { ...next, metadata };
    }
    if (typeof next?.statusId === 'string') {
        next = { ...next, statusId: replacePlaceholders(next.statusId) };
    }
    return next;
};

const getSkillClassSet = (skillClasses = []) =>
    new Set(
        (Array.isArray(skillClasses) ? skillClasses : [])
            .map((entry) => normalizeSkillClassName(entry))
            .filter(Boolean)
    );

// Whether this unit's stuns would stop it using a skill with these classes. A full stun always does;
// a unit that ignores partial stuns (Inner Sakura) is stopped only by a full stun.
const isUnitStunnedForSkill = (state, { classes = [], harmful = true } = {}) => {
    if (!state) return false;
    if (getStatusMetadataTotals(state).cannotUseSkills) return true;
    if (hasStatusMetadataFlag(state, 'ignoresPartialStuns')) return false;
    if (harmful && hasStatusMetadataFlag(state, 'cannotUseHarmfulSkills')) return true;
    if (!harmful && hasStatusMetadataFlag(state, 'cannotUseHelpfulSkills')) return true;
    const classSet = getSkillClassSet(classes);
    if ((hasStatusMetadataFlag(state, 'cannotUseNonMentalSkills') ||
        hasStatusMetadataFlag(state, 'cannotUseNonStrategicSkills')) && !classSet.has('strategic')) return true;
    return (Array.isArray(state.statuses) ? state.statuses : []).some((status) => {
        if ((Number(status?.remainingTurns) || 0) <= 0) return false;
        const blocked = status?.metadata?.cannotUseSkillClasses;
        return Array.isArray(blocked) && blocked.some((entry) =>
            classSet.has(typeof entry === 'string' ? entry.trim().toLowerCase() : ''));
    });
};

const getBlockedSkillIndices = (actorState) => {
    const blocked = new Set();
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const indices = status?.metadata?.cannotUseSkillIndices;
        if (!Array.isArray(indices)) return;
        indices.forEach((index) => {
            const parsed = Number.parseInt(index, 10);
            if (Number.isInteger(parsed) && parsed >= 0) {
                blocked.add(parsed);
            }
        });
    });
    return blocked;
};

const isSkillIndexBlockedForActor = (actorState, skillIndex) => {
    const parsed = Number.parseInt(skillIndex, 10);
    if (!Number.isInteger(parsed) || parsed < 0) return false;
    return getBlockedSkillIndices(actorState).has(parsed);
};

const doesTargetIgnoreSkillByClass = ({ targetState, skillClasses = [], isEnemySkill = false }) => {
    if (!isEnemySkill) return false;
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    if (!statuses.length) return false;
    const classSet = getSkillClassSet(skillClasses);
    if (!classSet.size) return false;
    return statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        const ignored = status?.metadata?.ignoreSkillClasses;
        if (Array.isArray(ignored) && ignored.length > 0) {
            if (
                ignored.some((entry) =>
                    classSet.has(typeof entry === 'string' ? entry.trim().toLowerCase() : '')
                )
            ) {
                return true;
            }
        }
        if (Boolean(status?.metadata?.ignoreEnemyPhysicalSkills) && classSet.has('physical')) {
            return true;
        }
        return false;
    });
};

const getCharacterActiveSkillIndices = (character) => {
    const skills = Array.isArray(character?.skills) ? character.skills : [];
    const visible = [];
    for (let i = 0; i < skills.length; i += 1) {
        const skill = skills[i];
        if (!skill || skill.isHidden) continue;
        visible.push(i);
        if (visible.length >= 4) break;
    }
    if (visible.length >= 4) return visible;
    const fallback = [];
    for (let i = 0; i < skills.length && fallback.length < 4; i += 1) {
        fallback.push(i);
    }
    return fallback;
};

const skillMatchesReflectRule = ({ statusMetadata = {}, skillClasses = [], skillIsHarmful = false }) => {
    if (!statusMetadata || typeof statusMetadata !== 'object') return false;
    if (Boolean(statusMetadata.reflectOnlyHarmfulSkills) && !skillIsHarmful) return false;
    if (
        Array.isArray(statusMetadata.reflectOnlySkillClasses) &&
        statusMetadata.reflectOnlySkillClasses.length > 0 &&
        !statusMetadata.reflectOnlySkillClasses.some((entry) => hasSkillClass(skillClasses, entry))
    ) {
        return false;
    }
    if (
        Array.isArray(statusMetadata.reflectExcludeSkillClasses) &&
        statusMetadata.reflectExcludeSkillClasses.some((entry) => hasSkillClass(skillClasses, entry))
    ) {
        return false;
    }
    return true;
};

const getAdditionalIncomingStatusDuration = ({ targetState, incomingStatusId, incomingMetadata }) => {
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    if (!statuses.length) return 0;
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const rules = Array.isArray(status?.metadata?.extendIncomingStatusDuration)
            ? status.metadata.extendIncomingStatusDuration
            : [];
        if (!rules.length) return sum;
        const bonus = rules.reduce((acc, rule) => {
            const by = Number(rule?.by) || 0;
            if (by <= 0) return acc;
            if (rule?.whenStatusId && rule.whenStatusId !== incomingStatusId) return acc;
            if (
                rule?.whenStatusHasMetadataFlag &&
                !Boolean(incomingMetadata?.[rule.whenStatusHasMetadataFlag])
            ) {
                return acc;
            }
            return acc + by;
        }, 0);
        return sum + bonus;
    }, 0);
};

const getSkillSpecificDamageBonus = (actorState, skillId) => {
    if (!skillId) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const bonuses = status?.metadata?.skillDamageBonuses;
        if (!bonuses || typeof bonuses !== 'object') return sum;
        return sum + (Number(bonuses[skillId]) || 0);
    }, 0);
};

// Extra damage against a target that would be invulnerable to this skill (e.g. Zabuza's Silent Killing).
const getInvulnerableTargetDamageBonus = (actorState, targetUnit, skillClasses = []) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    const bonus = statuses.reduce((sum, status) => isStatusActiveForMetadata(status)
        ? sum + Math.max(0, Number(status?.metadata?.bonusDamageAgainstInvulnerableTargets) || 0) : sum, 0);
    return bonus > 0 && isUnitInvulnerableForSkill(targetUnit, skillClasses) ? bonus : 0;
};

const getSkillSpecificHealingBonus = (actorState, skillId) => {
    if (!skillId) return 0;
    return (Array.isArray(actorState?.statuses) ? actorState.statuses : []).reduce((sum, status) => {
        if ((Number(status?.remainingTurns) || 0) <= 0) return sum;
        return sum + Math.max(0, Number(status?.metadata?.skillHealingBonuses?.[skillId]) || 0);
    }, 0);
};

const getCharacterPassiveDamageBonus = ({ actorState, actorUsername, actorSlot, targetState, skillClasses }) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    if (!hasSkillClass(skillClasses || [], 'physical')) return 0;
    const hasHelpfulEffect = statuses.some(
        (status) => (Number(status?.remainingTurns) || 0) > 0 &&
            status?.metadata?.passive !== true &&
            status?.metadata?.harmful !== true &&
            (status?.metadata?.helpful === true ||
                (actorUsername && status?.sourceUsername === actorUsername))
    );
    return statuses.reduce((sum, status) => {
        if ((Number(status?.remainingTurns) || 0) <= 0 || status?.metadata?.passive !== true) return sum;
        const metadata = status.metadata;
        if (hasHelpfulEffect) {
            sum += Math.max(0, Number(metadata.physicalDamageBonusWhileHelpful) || 0);
        }
        const against = metadata.physicalDamageBonusAgainstTargetStatus;
        if (against?.statusId && (targetState?.statuses || []).some((targetStatus) =>
            targetStatus?.id === against.statusId &&
            (Number(targetStatus?.remainingTurns) || 0) > 0 &&
            targetStatus?.sourceUsername === actorUsername &&
            (actorSlot === null || targetStatus?.sourceSlot === actorSlot)
        )) {
            sum += Math.max(0, Number(against.amount) || 0);
        }
        return sum;
    }, 0);
};

const getSamePreviousTargetDamageBonus = ({ actorState, recipient, skillId }) => {
    if (!actorState || !recipient || !skillId) return 0;
    const previousTargetKey =
        typeof actorState?.snapshots?.previousSkillTargetKey === 'string'
            ? actorState.snapshots.previousSkillTargetKey
            : '';
    if (!previousTargetKey || previousTargetKey !== `${recipient.username}:${recipient.slot}`) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const metadata = status?.metadata || {};
        const allowedSkillIds = Array.isArray(metadata.samePreviousTargetDamageBonusSkillIds)
            ? metadata.samePreviousTargetDamageBonusSkillIds.filter((entry) => typeof entry === 'string' && entry)
            : [];
        if (allowedSkillIds.length > 0 && !allowedSkillIds.includes(skillId)) return sum;
        return sum + Math.max(0, Number(metadata.samePreviousTargetDamageBonusFlat) || 0);
    }, 0);
};

const getSkillSpecificCooldownIncrease = (actorState, skillId) => {
    if (!skillId) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const increases = status?.metadata?.skillCooldownIncreaseBySkillId;
        if (!increases || typeof increases !== 'object') return sum;
        return sum + (Number(increases[skillId]) || 0);
    }, 0);
};

const getSkillSpecificDurationBonus = (actorState, skillId) => {
    if (!skillId) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const bonuses = status?.metadata?.skillDurationBonuses;
        if (!bonuses || typeof bonuses !== 'object') return sum;
        return sum + Math.max(0, Number(bonuses[skillId]) || 0);
    }, 0);
};

const hasSkillSpecificStatusFlag = (actorState, skillId, metadataKey) => {
    if (!skillId || !metadataKey) return false;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    const matchesSkillId = (value) => {
        if (Array.isArray(value)) {
            return value.some((entry) => entry === skillId);
        }
        if (value && typeof value === 'object') {
            return Boolean(value[skillId]);
        }
        return value === skillId;
    };
    return statuses.some((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return false;
        return matchesSkillId(status?.metadata?.[metadataKey]);
    });
};

const rollPercentSuccess = (chancePercent) => {
    const chance = Math.max(0, Math.min(100, Number(chancePercent) || 0));
    if (chance <= 0) return false;
    return Math.random() * 100 < chance;
};

const getEvadeChanceAgainstSkill = ({ targetState, skillClasses, isEnemySkill }) => {
    if (!isEnemySkill) return 0;
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    const skillIsMental = hasSkillClass(skillClasses, 'mental');
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const metadata = status?.metadata || {};
        const evade = Math.max(0, Number(metadata.evadeChancePercent) || 0);
        if (evade <= 0) return sum;
        if (metadata.evadeAgainstNonMental && skillIsMental) return sum;
        sum += evade;
        return sum;
    }, 0);
};

const applyOnEvadeBonuses = ({
    targetState,
    sourceUsername,
    sourceSlot,
    sourceSkillId,
    skillClasses,
}) => {
    const statuses = Array.isArray(targetState?.statuses) ? targetState.statuses : [];
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const metadata = status?.metadata || {};
        const bonusSourceSkillId = status?.sourceSkillId || sourceSkillId || null;
        const classBonuses = metadata.onEvadeSkillClassBonuses;
        if (classBonuses && typeof classBonuses === 'object') {
            Object.entries(classBonuses).forEach(([skillClass, bonus]) => {
                if (!hasSkillClass(skillClasses, skillClass)) return;
                const statusId = bonus?.statusId;
                if (!statusId) return;
                applyStatus({
                    targetState,
                    statusId,
                    duration: Number(bonus?.duration) || 99,
                    sourceSkillId: bonusSourceSkillId,
                    sourceUsername: sourceUsername || null,
                    sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
                    metadata: bonus?.metadata || {},
                    fresh: false,
                });
            });
        }
        const onEvadeApplyStatus = metadata.onEvadeApplyStatus;
        if (onEvadeApplyStatus?.statusId) {
            applyStatus({
                targetState,
                statusId: onEvadeApplyStatus.statusId,
                duration: Number(onEvadeApplyStatus?.duration) || 1,
                sourceSkillId: bonusSourceSkillId,
                sourceUsername: sourceUsername || null,
                sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
                metadata: onEvadeApplyStatus?.metadata || {},
                fresh: false,
            });
        }
    });
};

const applyOnSkillEvadedBonuses = ({
    actorState,
    ownerUsername,
    ownerSlot,
    sourceUsername,
    sourceSlot,
    sourceSkillId,
}) => {
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    const triggeredStatusIds = new Set();
    statuses.forEach((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return;
        const applyStatusToOwner = status?.metadata?.onOwnerSkillEvadedApplyStatusToOwner;
        if (!applyStatusToOwner?.statusId) return;
        applyStatus({
            targetState: actorState,
            statusId: applyStatusToOwner.statusId,
            duration: applyStatusToOwner.duration,
            sourceSkillId: status?.sourceSkillId || sourceSkillId || null,
            sourceUsername: ownerUsername || sourceUsername || null,
            sourceSlot: Number.isInteger(ownerSlot)
                ? ownerSlot
                : Number.isInteger(sourceSlot)
                ? sourceSlot
                : null,
            metadata: applyStatusToOwner.metadata || {},
            fresh: false,
        });
        if (status?.id && !Boolean(status?.metadata?.persistOnOwnerSkillEvadedTrigger)) {
            triggeredStatusIds.add(status.id);
        }
    });
    if (triggeredStatusIds.size > 0) {
        actorState.statuses = (Array.isArray(actorState.statuses) ? actorState.statuses : []).filter(
            (status) => !triggeredStatusIds.has(status?.id)
        );
    }
};

const isHarmfulEffect = (effect) => {
    const type = effect?.type;
    if (type === 'damage' || type === 'health_steal_damage') return true;
    if (type === 'execute_below_hp') return true;
    if (type === 'destroy_destructible_defense') return true;
    if (type === 'modify_cooldowns') {
        const amount = Number(effect?.amount) || 0;
        return amount > 0 || Boolean(effect?.metadata?.harmful);
    }
    if (type === 'apply_status') {
        const metadata = effect?.metadata || {};
        return Boolean(
            metadata.harmful ||
                metadata.cannotUseSkills ||
                metadata.cannotUseHelpfulSkills ||
                metadata.cannotUseHarmfulSkills ||
                metadata.cannotUseNonMentalSkills ||
                metadata.cannotUseNonStrategicSkills ||
                metadata.useChosenSkillClassForCannotUseSkillClasses ||
                (Array.isArray(metadata.cannotUseSkillClasses) && metadata.cannotUseSkillClasses.length > 0) ||
                metadata.cannotReduceDamage ||
                metadata.cannotBecomeInvulnerable ||
                metadata.taunt
        );
    }
    return false;
};

const skillHasHarmfulEffects = (skill) => {
    const effects = Array.isArray(skill?.effects) ? skill.effects : [];
    return effects.some((effect) => isHarmfulEffect(effect));
};

const getLivingTeamPassiveChakraCount = (match, characters, username, passiveKey, turnCount = 0) => {
    const units = Array.isArray(match?.board?.[username]) ? match.board[username] : [];
    return units.reduce((sum, unit) => {
        if (!unit || unit.alive === false) return sum;
        const passive = characters?.[unit.rosterIndex]?.passive;
        if (passiveKey === 'teamRandomChakraEveryOwnTurns') {
            const interval = Math.max(0, Number(passive?.[passiveKey]) || 0);
            return sum + (interval > 0 && turnCount > 0 && turnCount % interval === 0 ? 1 : 0);
        }
        return sum + Math.max(0, Number(passive?.[passiveKey]) || 0);
    }, 0);
};

const getTeamStatusMetadataMax = ({ match, username, metadataKey }) => {
    if (!match || !username || !metadataKey) return 0;
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    let maxValue = 0;
    units.forEach((unit) => {
        if (!unit || unit.alive === false) return;
        const state = ensureUnitStateShape(unit);
        const statuses = Array.isArray(state.statuses) ? state.statuses : [];
        statuses.forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return;
            const value = Math.max(0, Number(status?.metadata?.[metadataKey]) || 0);
            maxValue = Math.max(maxValue, value);
        });
    });
    return maxValue;
};

const maybeTriggerReflectDamage = ({ match, turnMarker, actingUsername, recipient, actorUnit }) => {
    if (!recipient?.unit || recipient.unit.alive === false) return;
    if (!actorUnit || actorUnit.alive === false) return;
    if (recipient.username === actingUsername) return;

    const targetState = ensureUnitStateShape(recipient.unit);
    const statuses = Array.isArray(targetState.statuses) ? targetState.statuses : [];
    const sharinganStatus = statuses.find((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        const reflectAmount = Number(status?.metadata?.reflectFirstHarmfulDamage) || 0;
        return remaining > 0 && reflectAmount > 0;
    });
    if (!sharinganStatus) return;

    const metadata = sharinganStatus.metadata || {};
    if (metadata._lastReflectTurnMarker === turnMarker) return;
    metadata._lastReflectTurnMarker = turnMarker;
    sharinganStatus.metadata = metadata;

    const reflectAmount = Number(metadata.reflectFirstHarmfulDamage) || 0;
    if (reflectAmount <= 0) return;
    applyDamageToUnit(actorUnit, reflectAmount, {
        match,
        sourceUsername: recipient.username,
        sourceSlot: Number.isInteger(recipient.slot) ? recipient.slot : null,
        targetUsername: actingUsername,
        sourceSkillId: sharinganStatus?.sourceSkillId || null,
        damageDebugReason: 'reflect',
    });
};

const applyCounteredAlternativeEffects = ({
    match,
    actingUsername,
    actorSlot,
    actorUnit,
    recipient,
    skill,
}) => {
    let count = 0;
    if (!skill || typeof skill !== 'object') return count;

    const explicitAlt = Array.isArray(skill?.whenCounteredEffects)
        ? skill.whenCounteredEffects
        : Array.isArray(skill?.counteredEffects)
        ? skill.counteredEffects
        : Array.isArray(skill?.onCounteredEffects)
        ? skill.onCounteredEffects
        : [];

    const conditionalAlt = (Array.isArray(skill?.effects) ? skill.effects : []).filter((effect) =>
        Boolean(
            effect?.whenCountered ||
            effect?.ifCountered ||
            effect?.condition?.countered ||
            effect?.condition?.counter ||
            effect?.type === 'countered_alternative'
        )
    );

    const allAlt = [...explicitAlt, ...conditionalAlt];
    if (allAlt.length === 0) return 0;

    allAlt.forEach((rawEffect) => {
        const effect = materializeEffectWithSkillClassChoice(rawEffect, null);
        if (!effect || typeof effect !== 'object') return;

        const targetType = String(effect.scope || effect.target || 'target').trim().toLowerCase();
        let targetList = [recipient];
        if (targetType === 'self' || targetType === 'actor') {
            targetList = [{ username: actingUsername, slot: actorSlot, unit: actorUnit }];
        }

        targetList.forEach((targetEntry) => {
            if (!targetEntry?.unit || targetEntry.unit.alive === false) return;
            const targetState = ensureUnitStateShape(targetEntry.unit);

            if (effect.type === 'damage' && Math.max(0, Number(effect.amount) || 0) > 0) {
                applyDamageToUnit(targetEntry.unit, Number(effect.amount), {
                    match,
                    sourceUsername: actingUsername,
                    sourceSlot: actorSlot,
                    targetUsername: targetEntry.username,
                    sourceSkillId: skill.id || null,
                    damageDebugReason: 'when_countered_alternative',
                });
                count += 1;
            } else if (effect.type === 'apply_status' && effect.statusId) {
                applyStatus({
                    targetState,
                    statusId: effect.statusId,
                    duration: Math.max(0, Number(effect.duration) || 1),
                    sourceSkillId: skill.id || null,
                    sourceUsername: actingUsername,
                    sourceSlot: actorSlot,
                    metadata: effect.metadata || {},
                    fresh: true,
                });
                count += 1;
            } else if (effect.type === 'heal' && Math.max(0, Number(effect.amount) || 0) > 0) {
                applyHealToUnit(targetEntry.unit, Number(effect.amount));
                count += 1;
            }
        });
    });

    return count;
};

const maybeTriggerReactiveDefenses = ({
    match,
    turnMarker,
    actingUsername,
    recipient,
    actorUnit,
    skillClasses = [],
    skillIsHarmful = false,
    sourceSkillId = null,
    allowSelfTrapTrigger = false,
    skill = null,
    characters = [],
    // The units the acting skill is aimed at (self traps only), for triggerOnlyOnSkillTargetingSource.
    skillTargetUnits = null,
}) => {
    if (!recipient?.unit || recipient.unit.alive === false) return false;
    if (!actorUnit || actorUnit.alive === false) return false;
    const isSelfTrapTrigger = recipient.username === actingUsername;
    if (isSelfTrapTrigger && !allowSelfTrapTrigger) return false;

    if (!isSelfTrapTrigger) {
        maybeTriggerReflectDamage({
            match,
            turnMarker,
            actingUsername,
            recipient,
            actorUnit,
        });
    }

    const targetState = ensureUnitStateShape(recipient.unit);
    const statuses = Array.isArray(targetState.statuses) ? targetState.statuses : [];
    if (skillIsHarmful) {
        const removeStatusIdsOnEnemyHarmfulSkill = new Set();
        statuses.forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return;
            const removeIds = Array.isArray(status?.metadata?.removeStatusIdsOnEnemyHarmfulSkill)
                ? status.metadata.removeStatusIdsOnEnemyHarmfulSkill.filter((id) => typeof id === 'string' && id)
                : [];
            removeIds.forEach((id) => removeStatusIdsOnEnemyHarmfulSkill.add(id));
        });
        if (removeStatusIdsOnEnemyHarmfulSkill.size > 0) {
            targetState.statuses = statuses.filter(
                (status) => !removeStatusIdsOnEnemyHarmfulSkill.has(status?.id)
            );
        }
    }
    if (hasStatusMetadataFlag(targetState, 'ignoreCounters')) return false;
    // A counter or trap that keeps working (trapReappliesSelf) goes off at most once for one use of
    // an enemy skill, however many of that skill's effects reach its owner.
    const castKey = [turnMarker ?? '', Object.values(match?.economy?.turnCounts || {}).reduce((sum, count) => sum + (Number(count) || 0), 0),
        actingUsername, (match?.board?.[actingUsername] || []).indexOf(actorUnit), sourceSkillId || skill?.id || ''].join('|');
    const trapIndex = statuses.findIndex((status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        // A counter placed by the acting team cannot counter that team's own skill.
        if (status?.sourceUsername === actingUsername) return false;
        const metadata = status?.metadata || {};
        if (metadata.trapReappliesSelf && metadata._lastTriggerCast === castKey) return false;
        if (!skillIsHarmful && !Boolean(metadata.triggerOnOwnerHelpfulSkill)) return false;
        if (metadata.triggerOnEnemyPhysicalOrStrategicSkill &&
            !hasSkillClass(skillClasses, 'physical') && !hasSkillClass(skillClasses, 'strategic')) return false;
        if (metadata.triggerOnEnemyHarmfulNonMental && hasSkillClass(skillClasses, 'mental')) return false;
        if (metadata.triggerOnEnemyHarmfulNonStrategic && hasSkillClass(skillClasses, 'strategic')) return false;
        // A trap on an enemy that only goes off when that enemy's skill is aimed at whoever placed it.
        if (metadata.triggerOnlyOnSkillTargetingSource && isSelfTrapTrigger) {
            const placedBy = match?.board?.[status?.sourceUsername]?.[Number(status?.sourceSlot)] || null;
            if (!placedBy || !Array.isArray(skillTargetUnits) || !skillTargetUnits.includes(placedBy)) return false;
        }
        if (metadata.triggerOnlyOnDamagingSkill && !(Array.isArray(skill?.effects) && skill.effects.some((effect) =>
            effect?.type === 'damage' || effect?.type === 'health_steal_damage' ||
            Math.max(0, Number(effect?.metadata?.turnEndDamage) || 0) > 0))) return false;
        if (Array.isArray(metadata.triggerOnEnemyHarmfulSkillClassesAny) &&
            metadata.triggerOnEnemyHarmfulSkillClassesAny.length > 0 &&
            !metadata.triggerOnEnemyHarmfulSkillClassesAny.some((entry) => hasSkillClass(skillClasses, entry))) return false;
        return (
            remaining > 0 &&
            (!Boolean(metadata.triggerOnlyOnOwnerSkillUse) || isSelfTrapTrigger) &&
            (Boolean(metadata.triggerOnEnemyHarmfulNonMental) ||
                (Boolean(metadata.triggerOnOwnerHelpfulSkill) && isSelfTrapTrigger && !skillIsHarmful) ||
                Boolean(metadata.triggerOnEnemyHarmfulSkill) ||
                Boolean(metadata.triggerOnEnemyHarmfulNonStrategic) ||
                Boolean(metadata.triggerOnEnemyPhysicalOrStrategicSkill) ||
                Boolean(metadata.counterOnEnemySkillTargetingSelf) ||
                (Array.isArray(metadata.triggerOnEnemyHarmfulSkillClassesAny) &&
                    metadata.triggerOnEnemyHarmfulSkillClassesAny.length > 0))
        );
    });
    if (trapIndex < 0) return false;

    const trapStatus = statuses[trapIndex];
    if (trapStatus?.metadata?.trapReappliesSelf) trapStatus.metadata._lastTriggerCast = castKey;
    const trapMetadata = trapStatus?.metadata || {};
    const counterDamage = Math.max(0, Number(trapMetadata?.counterDamage) || 0);
    const counterDamageSkillClasses = Array.isArray(trapMetadata?.counterDamageSkillClasses)
        ? trapMetadata.counterDamageSkillClasses
        : [];
    if (counterDamage > 0 && (
        !trapMetadata?.counterDamageRespectsInvulnerability ||
        !isUnitInvulnerableForSkill(actorUnit, counterDamageSkillClasses, { afflictionDamage: true })
    )) {
        const counterSourceUsername = trapMetadata?.counterDamageAttributedToStatusSource
            ? trapStatus?.sourceUsername || recipient.username
            : recipient.username;
        const counterSourceSlot = trapMetadata?.counterDamageAttributedToStatusSource &&
            Number.isInteger(trapStatus?.sourceSlot)
            ? trapStatus.sourceSlot
            : Number.isInteger(recipient.slot) ? recipient.slot : null;
        applyDamageToUnit(actorUnit, counterDamage, {
            match,
            sourceUsername: counterSourceUsername,
            sourceSlot: counterSourceSlot,
            targetUsername: actingUsername,
            sourceSkillId: trapStatus?.sourceSkillId || null,
            skillClasses: counterDamageSkillClasses,
            damageDebugReason: 'counter',
            ignoreDamageReduction: Boolean(trapMetadata?.counterDamageIgnoresReduction),
            ignoreDestructibleDefense: Boolean(trapMetadata?.counterDamageIgnoresDestructibleDefense),
        });
    }

    if (trapMetadata?.counterStatusId && (
        !Number.isFinite(Number(trapMetadata?.counterStatusApplyIfTargetHpAtMost)) ||
        (Number(actorUnit?.hp) || 0) <= Number(trapMetadata.counterStatusApplyIfTargetHpAtMost)
    )) {
        const actorState = ensureUnitStateShape(actorUnit);
        const counterStatusMetadata =
            trapMetadata?.counterStatusMetadata && typeof trapMetadata.counterStatusMetadata === 'object'
                ? { ...trapMetadata.counterStatusMetadata }
                : {};
        // Snapshot the countered unit's skill count (its triggering skill is already counted)
        // so onExpireEffectsIfNoNewSkillUsed only fires if it skips using a new skill.
        (Array.isArray(counterStatusMetadata.copyTargetTotalSkillUseCountToKeys)
            ? counterStatusMetadata.copyTargetTotalSkillUseCountToKeys : [])
            .forEach((key) => {
                if (typeof key === 'string' && key) {
                    counterStatusMetadata[key] = Number(actorState?.totalSkillUseCount) || 0;
                }
            });
        if (Boolean(counterStatusMetadata?.taunt) && trapStatus?.sourceUsername) {
            counterStatusMetadata.cannotTargetAlliesOfUsername = trapStatus.sourceUsername;
            if (Number.isInteger(trapStatus?.sourceSlot)) {
                counterStatusMetadata.allowedTargetSlot = trapStatus.sourceSlot;
            }
        }
        applyStatus({
            targetState: actorState,
            statusId: trapMetadata.counterStatusId,
            duration: Math.max(0, Number(trapMetadata?.counterStatusDuration) || 0),
            sourceSkillId: trapStatus?.sourceSkillId || null,
            sourceUsername: recipient.username || null,
            sourceSlot: Number.isInteger(recipient.slot) ? recipient.slot : null,
            metadata: counterStatusMetadata,
            // Counter-applied statuses land during the triggering unit's turn, so they
            // need to start fresh or a 1-turn effect expires at that same turn end.
            fresh: trapMetadata?.counterStatusFresh === undefined
                ? true
                : Boolean(trapMetadata.counterStatusFresh),
        });
    }
    const counterApplyStatusToRecipient = trapMetadata?.counterApplyStatusToRecipient;
    if (counterApplyStatusToRecipient?.statusId && recipient?.unit && recipient.unit.alive !== false) {
        const recipientState = ensureUnitStateShape(recipient.unit);
        applyStatus({
            targetState: recipientState,
            statusId: counterApplyStatusToRecipient.statusId,
            duration: counterApplyStatusToRecipient.duration,
            sourceSkillId: trapStatus?.sourceSkillId || null,
            sourceUsername: trapStatus?.sourceUsername || null,
            sourceSlot: Number.isInteger(trapStatus?.sourceSlot) ? trapStatus.sourceSlot : null,
            metadata: counterApplyStatusToRecipient.metadata || {},
            fresh: true,
        });
    }
    const cancelEnemyStatusesByIdFromSelfSource = Array.isArray(
        trapMetadata?.cancelEnemyStatusesByIdFromSelfSource
    )
        ? trapMetadata.cancelEnemyStatusesByIdFromSelfSource.filter((id) => typeof id === 'string' && id)
        : [];
    if (
        cancelEnemyStatusesByIdFromSelfSource.length > 0 &&
        recipient.username &&
        Number.isInteger(recipient.slot) &&
        match
    ) {
        (match.players || [])
            .filter((player) => player?.username && player.username !== recipient.username)
            .forEach((player) => {
                const units = Array.isArray(match.board?.[player.username]) ? match.board[player.username] : [];
                units.forEach((unit) => {
                    if (!unit || unit.alive === false) return;
                    const state = ensureUnitStateShape(unit);
                    state.statuses = (Array.isArray(state.statuses) ? state.statuses : []).filter((status) => {
                        if (!status?.id || !cancelEnemyStatusesByIdFromSelfSource.includes(status.id)) {
                            return true;
                        }
                        return !(
                            status?.sourceUsername === recipient.username &&
                            Number(status?.sourceSlot) === Number(recipient.slot)
                        );
                    });
                });
            });
    }
    const counterApplyStatusToSourceOwner = trapMetadata?.counterApplyStatusToSourceOwner;
    if (
        counterApplyStatusToSourceOwner?.statusId &&
        trapStatus?.sourceUsername &&
        Number.isInteger(trapStatus?.sourceSlot)
    ) {
        const sourceUnit = match.board?.[trapStatus.sourceUsername]?.[Number(trapStatus.sourceSlot)] || null;
        if (sourceUnit && sourceUnit.alive !== false) {
            const sourceState = ensureUnitStateShape(sourceUnit);
            applyStatus({
                targetState: sourceState,
                statusId: counterApplyStatusToSourceOwner.statusId,
                duration: counterApplyStatusToSourceOwner.duration,
                sourceSkillId: trapStatus?.sourceSkillId || null,
                sourceUsername: trapStatus?.sourceUsername || null,
                sourceSlot: Number.isInteger(trapStatus?.sourceSlot) ? trapStatus.sourceSlot : null,
                metadata: counterApplyStatusToSourceOwner.metadata || {},
                fresh: false,
            });
        }
    }
    const counterCopySkillReplacementFor = trapMetadata?.counterCopySkillReplacementFor;
    const copyRequiresPassiveName = trapMetadata?.counterCopyRequiresPassiveName;
    const copyOwnerUnit = trapStatus?.sourceUsername && Number.isInteger(trapStatus?.sourceSlot)
        ? match.board?.[trapStatus.sourceUsername]?.[Number(trapStatus.sourceSlot)] || null
        : null;
    const hasCopyPassive = !copyRequiresPassiveName || (
        Array.isArray(copyOwnerUnit?.state?.statuses) &&
        copyOwnerUnit.state.statuses.some((status) =>
            (Number(status?.remainingTurns) || 0) > 0 &&
            status?.metadata?.passive === true &&
            status?.metadata?.sourceSkillName === copyRequiresPassiveName
        )
    );
    const copyBlockedBySkill = Boolean(trapMetadata?.counterCopyExcludeUniqueAndPreparation) && (
        hasSkillClass(skill?.classes || [], 'unique') ||
        Boolean(skill?.requiresPreparation) ||
        Boolean(skill?.hiddenFromSelectionViewer) ||
        Boolean(skill?.isHidden)
    );
    if (
        typeof counterCopySkillReplacementFor === 'string' &&
        counterCopySkillReplacementFor &&
        hasCopyPassive &&
        !copyBlockedBySkill &&
        typeof sourceSkillId === 'string' &&
        sourceSkillId &&
        trapStatus?.sourceUsername &&
        Number.isInteger(trapStatus?.sourceSlot)
    ) {
        const trapSetterUnit = match.board?.[trapStatus.sourceUsername]?.[Number(trapStatus.sourceSlot)] || null;
        if (trapSetterUnit && trapSetterUnit.alive !== false) {
            const trapSetterState = ensureUnitStateShape(trapSetterUnit);
            const copyDuration = Math.max(1, Number(trapMetadata?.counterCopySkillReplacementDuration) || 1);
            applyStatus({
                targetState: trapSetterState,
                statusId: `${counterCopySkillReplacementFor}_copied_skill`,
                duration: copyDuration,
                sourceSkillId: trapStatus?.sourceSkillId || null,
                sourceUsername: trapStatus?.sourceUsername || null,
                sourceSlot: Number.isInteger(trapStatus?.sourceSlot) ? trapStatus.sourceSlot : null,
                metadata: {
                    helpful: true,
                    skillReplacements: { [counterCopySkillReplacementFor]: sourceSkillId },
                    ...(Array.isArray(trapMetadata?.counterCopiedSkillEnergy)
                        ? {
                              skillCostOverridesBySkillId: {
                                  [sourceSkillId]: {
                                      energy: trapMetadata.counterCopiedSkillEnergy,
                                  },
                              },
                          }
                        : {}),
                    tooltipText: 'This character has copied an enemy skill.',
                },
                fresh: false,
            });
        }
    }
    const counterEffectsToSourceOwner = Array.isArray(trapMetadata?.counterEffectsToSourceOwner)
        ? trapMetadata.counterEffectsToSourceOwner.filter((entry) => entry && typeof entry === 'object')
        : [];
    if (counterEffectsToSourceOwner.length > 0 && trapStatus?.sourceUsername && Number.isInteger(trapStatus?.sourceSlot)) {
        const sourceUnit = match.board?.[trapStatus.sourceUsername]?.[Number(trapStatus.sourceSlot)] || null;
        if (sourceUnit && sourceUnit.alive !== false) {
            const sourceState = ensureUnitStateShape(sourceUnit);
            const materializedEffects = counterEffectsToSourceOwner.map((effect) => {
                if (
                    effect?.type === 'modify_cooldowns' &&
                    Boolean(effect?.metadata?.targetTriggeredSkillOnly) &&
                    typeof sourceSkillId === 'string' &&
                    sourceSkillId
                ) {
                    return {
                        ...effect,
                        skillIds: [sourceSkillId],
                    };
                }
                return effect;
            });
            applyTriggeredEffectsFromStatus({
                effects: materializedEffects,
                match,
                status: trapStatus,
                targetUnit: sourceUnit,
                targetState: sourceState,
                targetUsername: trapStatus.sourceUsername,
                targetSlot: Number.isInteger(trapStatus.sourceSlot) ? trapStatus.sourceSlot : null,
            });
        }
    }
    const counterEffectsToAttacker = Array.isArray(trapMetadata?.counterEffectsToAttacker)
        ? trapMetadata.counterEffectsToAttacker.filter((entry) => entry && typeof entry === 'object')
        : [];
    if (counterEffectsToAttacker.length > 0) {
        applyTriggeredEffectsFromStatus({
            effects: counterEffectsToAttacker,
            match,
            status: trapStatus,
            targetUnit: actorUnit,
            targetState: ensureUnitStateShape(actorUnit),
            targetUsername: actingUsername,
            targetSlot: Array.isArray(match?.board?.[actingUsername])
                ? match.board[actingUsername].indexOf(actorUnit) : null,
        });
    }
    if (Array.isArray(trapMetadata?.counterEffectsToEnemiesOfSource) && trapMetadata.counterEffectsToEnemiesOfSource.length > 0) {
        applyTriggeredEffectsToRecipients({
            effects: trapMetadata.counterEffectsToEnemiesOfSource,
            match,
            status: trapStatus,
            recipients: getAliveEnemyRecipients({
                match,
                username: trapStatus?.sourceUsername || '',
            }),
        });
    }

    // Character Rules: "when this status counters a skill".
    if (hasRules(trapStatus) && recipient?.username && Number.isInteger(recipient?.slot)) {
        ruleRunner().fireStatus({
            match, event: 'countered', username: recipient.username, slot: recipient.slot, status: trapStatus,
        });
    }

    const alternativeEffectsAppliedCount = applyCounteredAlternativeEffects({
        match,
        actingUsername,
        actorSlot: Number.isInteger(recipient?.slot) ? recipient.slot : 0,
        actorUnit,
        recipient,
        skill,
    });

    if (match) {
        if (!Array.isArray(match.combatEvents)) {
            match.combatEvents = [];
        }
        const actorChar = Number.isInteger(actorUnit?.rosterIndex) ? characters?.[actorUnit.rosterIndex] : null;
        const recipientChar = Number.isInteger(recipient?.unit?.rosterIndex) ? characters?.[recipient.unit.rosterIndex] : null;
        const trapSourceUnit = trapStatus?.sourceUsername && Number.isInteger(trapStatus?.sourceSlot)
            ? match.board?.[trapStatus.sourceUsername]?.[Number(trapStatus.sourceSlot)]
            : recipient.unit;
        const trapSourceChar = Number.isInteger(trapSourceUnit?.rosterIndex) ? characters?.[trapSourceUnit.rosterIndex] : null;

        const counterSkillName = trapMetadata?.sourceSkillName || trapStatus?.sourceSkillId || 'Counter Skill';
        const incomingSkillName = skill?.name || sourceSkillId || 'Skill';

        const eventId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const counterEvent = {
            id: eventId,
            timestamp: Date.now(),
            outcome: 'countered',
            sourceCharacterId: actorChar?.id || actorChar?.characterId || null,
            targetCharacterId: recipientChar?.id || recipientChar?.characterId || null,
            skillId: skill?.id || sourceSkillId || null,
            skillName: incomingSkillName,
            counterEffectId: trapStatus?.id || null,
            counterSourceCharacterId: trapSourceChar?.id || trapSourceChar?.characterId || null,
            counterSourceSkillId: trapStatus?.sourceSkillId || null,
            counterSourceSkillName: counterSkillName,
            counterEffectsApplied: true,
            alternativeEffectsApplied: alternativeEffectsAppliedCount > 0,
            message: `${counterSkillName} countered ${incomingSkillName}.`,
        };
        match.combatEvents.push(counterEvent);
        if (match.combatEvents.length > 50) {
            match.combatEvents.shift();
        }
    }

    const counterOwnerUsername = trapStatus?.sourceUsername ||
        (recipient.username !== actingUsername ? recipient.username : null);
    if (counterOwnerUsername && counterOwnerUsername !== actingUsername) {
        (match?.board?.[counterOwnerUsername] || []).forEach((unit, slot) => {
            if (!unit || unit.alive === false) return;
            const character = characters?.[unit.rosterIndex];
            const renewal = character?.passive?.onEnemySkillCounteredDefense;
            const statusId = renewal?.statusId;
            const points = Math.max(0, Number(renewal?.points) || 0);
            const startingStatus = character?.startStatuses?.find((entry) => entry?.statusId === statusId);
            if (!statusId || !points || !startingStatus) return;
            applyStatus({
                targetState: ensureUnitStateShape(unit),
                statusId,
                duration: startingStatus.duration,
                sourceSkillId: null,
                sourceUsername: counterOwnerUsername,
                sourceSlot: slot,
                metadata: { ...startingStatus.metadata, destructibleDefensePoints: points },
                fresh: false,
            });
        });
    }

    const removeStatusGroupIdsOnTrigger = [
        ...(typeof trapMetadata?.removeStatusGroupIdOnTrigger === 'string' && trapMetadata.removeStatusGroupIdOnTrigger
            ? [trapMetadata.removeStatusGroupIdOnTrigger]
            : []),
        ...(Array.isArray(trapMetadata?.removeStatusGroupIdsOnTrigger)
            ? trapMetadata.removeStatusGroupIdsOnTrigger.filter((entry) => typeof entry === 'string' && entry)
            : []),
    ];
    if (removeStatusGroupIdsOnTrigger.length > 0 && recipient.username && match) {
        const removeGroups = new Set(removeStatusGroupIdsOnTrigger);
        const teamUnits = Array.isArray(match.board?.[recipient.username]) ? match.board[recipient.username] : [];
        teamUnits.forEach((teamUnit) => {
            if (!teamUnit || teamUnit.alive === false) return;
            const teamState = ensureUnitStateShape(teamUnit);
            teamState.statuses = (Array.isArray(teamState.statuses) ? teamState.statuses : []).filter((status) => {
                const groupId = status?.metadata?.statusGroupId;
                return !groupId || !removeGroups.has(groupId);
            });
        });
    }
    if (trapMetadata?.usedStatusId) {
        applyStatus({
            targetState,
            statusId: trapMetadata.usedStatusId,
            duration: Math.max(0, Number(trapMetadata?.usedStatusDuration) || 1),
            sourceSkillId: trapStatus?.sourceSkillId || null,
            sourceUsername: trapStatus?.sourceUsername || null,
            sourceSlot: Number.isInteger(trapStatus?.sourceSlot) ? trapStatus.sourceSlot : null,
            metadata: trapMetadata?.usedStatusMetadata || {},
            fresh: false,
        });
    }

    towerHooksFor(match)?.onCounter?.({ match, actingUsername, actorUnit, recipient, trapStatus, skill });
    if (!trapMetadata?.trapReappliesSelf) {
        if (targetState.statuses === statuses) {
            statuses.splice(trapIndex, 1);
        } else {
            // A status-group removal above replaced this unit's list; drop the trap from
            // the current list instead of restoring the stale one (which would revive
            // the grouped statuses that were just removed).
            targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : [])
                .filter((status) => status !== trapStatus);
        }
    }
    const cancelsSkill = Boolean(trapMetadata?.counterCancelsSkill ?? true);
    // Character Rules: "a counter of this team succeeded" (it cancelled the skill), or "a trap or
    // reaction went off" (the skill still lands). The owner is whoever placed it.
    if (match) {
        const ownerUsername = trapStatus?.sourceUsername || recipient?.username || null;
        const ownerSlot = trapStatus?.sourceUsername ? trapStatus?.sourceSlot : recipient?.slot;
        if (ownerUsername && ownerUsername !== actingUsername) {
            fireSuccessEvent(match, cancelsSkill ? 'counterSucceeds' : 'trapSprung', {
                actorUsername: ownerUsername, actorSlot: ownerSlot,
                attackerUsername: actingUsername,
                attackerSlot: (match.board?.[actingUsername] || []).indexOf(actorUnit),
                skillId: skill?.id || sourceSkillId || null, classes: skill?.classes || skillClasses || [],
            });
        }
    }
    // Character Rules: "when a skill is countered", for the unit whose skill this counter cancelled.
    if (cancelsSkill && match) {
        const counteredSlot = (match.board?.[actingUsername] || []).indexOf(actorUnit);
        if (counteredSlot >= 0) {
            ruleRunner().fireBoard({ match, event: 'skillCountered', info: {
                counteredUsername: actingUsername, counteredSlot,
                skillId: skill?.id || sourceSkillId || null, classes: skill?.classes || skillClasses || [],
            } });
        }
    }
    return cancelsSkill;
};

const turnMitigationByMatch = new WeakMap();

const createTurnMitigation = () => ({
    standard: new Map(),
    unpierceable: new Map(),
    unitKeys: new WeakMap(),
    nextUnitKey: 0,
});

const getTurnMitigationKey = (mitigation, unit) => {
    if (!mitigation.unitKeys.has(unit)) {
        mitigation.unitKeys.set(unit, `unit:${mitigation.nextUnitKey++}`);
    }
    return mitigation.unitKeys.get(unit);
};

// HP is whole numbers only. Percent-based effects round to the nearest point
// (halves round up); percent reduction rounds its running total, so a series of
// hits loses no more than half a point overall.
const roundHpAmount = (value) => Math.round(Math.max(0, Number(value) || 0));

// The slot of the unit that was hit, for its death triggers. Some damage (damage over time at the
// end of a turn) names only the team, so the slot is found on the board.
const targetSlotOf = (unit, context = {}) => {
    if (Number.isInteger(context?.targetSlot)) return context.targetSlot;
    const team = context?.match?.board?.[context?.targetUsername];
    const slot = Array.isArray(team) ? team.indexOf(unit) : -1;
    return slot >= 0 ? slot : null;
};

// Tower matches report every damage instance to the augment hooks after it lands.
const applyDamageToUnit = (unit, rawAmount, context = {}) => {
    const match = context?.match || activeResolution?.match || null;
    const tower = towerHooksFor(match);
    if (!tower?.onDamage || !unit) return applyDamageToUnitCore(unit, rawAmount, context);
    const hpBefore = Math.max(0, Number(unit.hp) || 0);
    const wasAlive = unit.alive !== false;
    const ddBefore = sumDestructibleDefense(unit);
    const dealt = applyDamageToUnitCore(unit, rawAmount, context);
    tower.onDamage({ match, unit, rawAmount, context, dealt, hpBefore, wasAlive, ddBefore, ddAfter: sumDestructibleDefense(unit) });
    return dealt;
};

const applyDamageToUnitCore = (unit, rawAmount, context = {}) => {
    if (!unit || unit.alive === false || isUnitBanished(unit)) return 0;
    const turnMitigation = context?.match ? turnMitigationByMatch.get(context.match) : null;
    const turnMitigationKey = turnMitigation ? getTurnMitigationKey(turnMitigation, unit) : null;
    const targetState = ensureUnitStateShape(unit);
    if (hasStatusMetadataFlag(targetState, 'ignoreAllDamage')) return 0;
    applyOnOwnerDamagedByBaseDamageBonuses({
        match: context?.match || null,
        targetState,
        targetUnit: unit,
        sourceUsername: context?.sourceUsername || null,
        targetUsername: context?.targetUsername || null,
        sourceSkillId: context?.sourceSkillId || null,
        sourceSlot: Number.isInteger(context?.sourceSlot) ? context.sourceSlot : null,
        sourceBaseDamage:
            Number.isFinite(context?.sourceBaseDamage) || Number(context?.sourceBaseDamage) === 0
                ? Number(context.sourceBaseDamage) || 0
                : Math.max(0, Number(rawAmount) || 0),
    });
    const wasAlive = unit.alive !== false;
    const ignoreEnemyDamage =
        hasStatusMetadataFlag(targetState, 'ignoreEnemyDamage') &&
        context?.sourceUsername &&
        context?.targetUsername &&
        context.sourceUsername !== context.targetUsername;
    if (ignoreEnemyDamage) {
        return 0;
    }
    const skillIsMental = hasSkillClass(context?.skillClasses || [], 'mental');
    const isPhysical = hasSkillClass(context?.skillClasses || [], 'physical');
    const ignoreEnemyPhysicalDamage =
        hasStatusMetadataFlag(targetState, 'ignoreEnemyPhysicalDamage') &&
        context?.sourceUsername &&
        context?.targetUsername &&
        context.sourceUsername !== context.targetUsername &&
        isPhysical;
    const ignoreEnemyNonMentalDamage =
        hasStatusMetadataFlag(targetState, 'ignoreEnemyNonMentalDamage') &&
        context?.sourceUsername &&
        context?.targetUsername &&
        context.sourceUsername !== context.targetUsername &&
        !skillIsMental;
    const damageForReflection = ignoreEnemyNonMentalDamage ? Math.max(0, Number(rawAmount) || 0) : 0;
    const cannotReduceDamage = hasStatusMetadataFlag(targetState, 'cannotReduceDamage');
    let incoming = Math.max(0, Number(rawAmount) || 0);
    const followupMark = (Array.isArray(targetState.statuses) ? targetState.statuses : []).find((status) =>
        (Number(status?.remainingTurns) || 0) > 0 &&
        (Number(status?.metadata?.allyFollowupDamageBonus) || 0) > 0 &&
        status?.sourceUsername === context?.sourceUsername &&
        Number.isInteger(status?.sourceSlot) &&
        Number.isInteger(context?.sourceSlot) &&
        status.sourceSlot !== context.sourceSlot
    );
    if (followupMark && incoming > 0) {
        incoming += Math.max(0, Number(followupMark.metadata.allyFollowupDamageBonus) || 0);
    }
    if (ignoreEnemyPhysicalDamage) {
        incoming = 0;
    }
    if (ignoreEnemyNonMentalDamage) {
        incoming = 0;
    }
    const incomingMultiplier = Math.max(0, Number(getStatusMetadataTotals(targetState, unit).damageTakenMultiplier) || 1);
    incoming = roundHpAmount(incoming * incomingMultiplier);
    if (incoming <= 0 && !ignoreEnemyNonMentalDamage) return 0;
    const skillClasses = Array.isArray(context?.skillClasses) ? context.skillClasses : [];
    const afflictionDamage =
        Boolean(context?.afflictionDamage) ||
        skillClasses.some((entry) => typeof entry === 'string' && entry.trim().toLowerCase() === 'affliction');
    if (incoming > 0 && context?.skillCastId && context?.turnMarker &&
        context?.sourceUsername && context?.targetUsername &&
        context.sourceUsername !== context.targetUsername) {
        const passive = (targetState.statuses || []).find((status) =>
            isStatusActiveForMetadata(status, unit) && status?.metadata?.passive === true &&
            Number(status.metadata.firstEnemyDamagingSkillReductionFlat) > 0);
        if (passive) {
            const snapshots = targetState.snapshots;
            if (snapshots.firstEnemyDamagingSkillTurnMarker !== context.turnMarker) {
                snapshots.firstEnemyDamagingSkillTurnMarker = context.turnMarker;
                snapshots.firstEnemyDamagingSkillCastId = context.skillCastId;
                snapshots.firstEnemyDamagingSkillReductionRemaining =
                    Math.max(0, Number(passive.metadata.firstEnemyDamagingSkillReductionFlat) || 0);
            }
            if (!afflictionDamage && snapshots.firstEnemyDamagingSkillCastId === context.skillCastId) {
                const reduction = Math.min(incoming,
                    Math.max(0, Number(snapshots.firstEnemyDamagingSkillReductionRemaining) || 0));
                incoming -= reduction;
                snapshots.firstEnemyDamagingSkillReductionRemaining -= reduction;
            }
        }
    }
    if (incoming > 0 && !afflictionDamage) {
        const sourceBarrierResult = consumeOutgoingBarrierOnSource({
            match: context?.match || null,
            sourceUsername: context?.sourceUsername || null,
            sourceSlot: Number.isInteger(context?.sourceSlot) ? context.sourceSlot : null,
            amount: incoming,
            afflictionDamage,
        });
        incoming = sourceBarrierResult.amount;
    }
    if (incoming <= 0 && !ignoreEnemyNonMentalDamage) return 0;

    // Destructible defense absorbs incoming damage first; overflow continues to HP.
    const clearDestructibleDefenseFirst = Boolean(context?.clearDestructibleDefenseFirst);
    if (clearDestructibleDefenseFirst) {
        (targetState?.statuses || []).forEach((status) => {
            if (status?.metadata && typeof status.metadata.destructibleDefensePoints === 'number') {
                status.metadata.destructibleDefensePoints = 0;
            }
        });
        refreshDerivedStatusTooltips(targetState);
    }
    const ignoreDestructibleDefense = Boolean(context?.ignoreDestructibleDefense) || afflictionDamage;
    if (!ignoreDestructibleDefense) {
        for (let i = 0; i < targetState.statuses.length && incoming > 0; i += 1) {
            const status = targetState.statuses[i];
            const points = Math.max(0, Number(status?.metadata?.destructibleDefensePoints) || 0);
            if (points <= 0) continue;
            const absorbed = Math.min(incoming, points);
            incoming -= absorbed;
            const remainingPoints = points - absorbed;
            const nextMetadata = { ...(status.metadata || {}), destructibleDefensePoints: remainingPoints };
            const restoreConfig =
                nextMetadata?.destructibleDefenseRestore &&
                typeof nextMetadata.destructibleDefenseRestore === 'object'
                    ? nextMetadata.destructibleDefenseRestore
                    : null;
            if (restoreConfig && absorbed > 0) {
                const thresholdDamageTaken = Math.max(1, Number(restoreConfig.thresholdDamageTaken) || 0);
                const triggerAtOrBelowPoints = Math.max(
                    0,
                    Number(restoreConfig.triggerAtOrBelowPoints)
                );
                const totalTaken = Math.max(0, Number(nextMetadata._destructibleDefenseDamageTaken) || 0) + absorbed;
                nextMetadata._destructibleDefenseDamageTaken = totalTaken;
                const alreadyTriggered = Boolean(nextMetadata._destructibleDefenseRestoreTriggered);
                const triggeredByDamageTaken = thresholdDamageTaken > 0 && totalTaken >= thresholdDamageTaken;
                const triggeredByRemainingPoints =
                    Number.isFinite(triggerAtOrBelowPoints) && remainingPoints <= triggerAtOrBelowPoints;
                if (!alreadyTriggered && (triggeredByDamageTaken || triggeredByRemainingPoints)) {
                    const delayTurns = Math.max(
                        0,
                        Number(restoreConfig.delayOwnerTurns ?? restoreConfig.ownerTurnRestoreCount) || 0
                    );
                    nextMetadata._destructibleDefenseRestoreTriggered = true;
                    nextMetadata._destructibleDefenseRestoreTurnsLeft = delayTurns;
                }
            }
            status.metadata = nextMetadata;
            if (typeof nextMetadata.tooltipTextTemplate === 'string' && nextMetadata.tooltipTextTemplate) {
                status.metadata.tooltipText = renderTooltipTemplate(nextMetadata.tooltipTextTemplate, nextMetadata);
            } else {
                status.metadata = syncDestructibleDefenseTooltip(status.metadata);
            }
            if (remainingPoints <= 0) {
                const removeStatusIdsOnBreak = Array.isArray(status?.metadata?.removeStatusIdsOnBreak)
                    ? status.metadata.removeStatusIdsOnBreak.filter((id) => typeof id === 'string' && id)
                    : [];
                if (removeStatusIdsOnBreak.length > 0) {
                    targetState.statuses = targetState.statuses.filter(
                        (entry) => !removeStatusIdsOnBreak.includes(entry?.id)
                    );
                    i = -1;
                    continue;
                }
                if (
                    Boolean(status?.metadata?.loseRandomChakraOnBreakByEnemy) &&
                    context?.match &&
                    context?.sourceUsername &&
                    context?.targetUsername &&
                    context.sourceUsername !== context.targetUsername
                ) {
                    removeRandomChakraFromMatch({
                        match: context.match,
                        username: context.sourceUsername,
                        amount: reduceOutgoingChakraLoss({
                            match: context.match, sourceUsername: status?.sourceUsername,
                            sourceSlot: status?.sourceSlot, amount: 1,
                        }),
                    });
                }
                const onBreakApplyStatusToSource = status?.metadata?.onBreakApplyStatusToSource;
                if (
                    onBreakApplyStatusToSource?.statusId &&
                    context?.match &&
                    context?.sourceUsername &&
                    Number.isInteger(context?.sourceSlot)
                ) {
                    const sourceUnit =
                        context.match.board?.[context.sourceUsername]?.[Number(context.sourceSlot)] || null;
                    if (sourceUnit && sourceUnit.alive !== false) {
                        applyStatus({
                            targetState: ensureUnitStateShape(sourceUnit),
                            statusId: onBreakApplyStatusToSource.statusId,
                            duration: onBreakApplyStatusToSource.duration,
                            sourceSkillId: status?.sourceSkillId || null,
                            sourceUsername: status?.sourceUsername || null,
                            sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                            metadata: onBreakApplyStatusToSource.metadata || {},
                            fresh: false,
                        });
                    }
                }
                const removeStatusIdsFromEnemyOnBreak = Array.isArray(
                    status?.metadata?.removeStatusIdsFromEnemyOnBreak
                )
                    ? status.metadata.removeStatusIdsFromEnemyOnBreak.filter(
                          (id) => typeof id === 'string' && id
                      )
                    : [];
                if (removeStatusIdsFromEnemyOnBreak.length > 0 && context?.match && context?.targetUsername) {
                    removeLinkedEnemyStatusesOnBreak({ match: context.match, ownerUsername: context.targetUsername,
                        ownerUnit: unit, status, statusIds: removeStatusIdsFromEnemyOnBreak });
                }
                targetState.statuses.splice(i, 1);
                i -= 1;
            }
        }
    }

    // Affliction defense (afflictionDefensePoints) works like destructible defense, but only
    // affliction damage uses it up. The status ends when its points run out.
    if (afflictionDamage && incoming > 0) {
        for (let i = 0; i < targetState.statuses.length && incoming > 0; i += 1) {
            const status = targetState.statuses[i];
            if (!isStatusActiveForMetadata(status, unit)) continue;
            const points = Math.max(0, Number(status?.metadata?.afflictionDefensePoints) || 0);
            if (points <= 0) continue;
            const absorbed = Math.min(incoming, points);
            incoming -= absorbed;
            const remainingPoints = points - absorbed;
            status.metadata = { ...status.metadata, afflictionDefensePoints: remainingPoints };
            if (typeof status.metadata.tooltipTextTemplate === 'string' && status.metadata.tooltipTextTemplate) {
                status.metadata.tooltipText = renderTooltipTemplate(status.metadata.tooltipTextTemplate, status.metadata);
            }
            if (remainingPoints <= 0) {
                targetState.statuses.splice(i, 1);
                i -= 1;
            }
        }
    }

    const totals = getStatusMetadataTotals(targetState, unit);
    const contextualMinimumHp = Math.max(
        Math.max(0, Number(context?.minimumHp) || 0),
        getContextualMinimumHp(targetState, unit, context)
    );
    const isPhysicalDamage = isPhysical || skillClasses.some(
        (entry) => typeof entry === 'string' && entry.trim().toLowerCase() === 'physical'
    );
    const ignoreDamageReduction = Boolean(context?.ignoreDamageReduction) || afflictionDamage;
    const damageTakenBonusFlat = Math.max(0, Number(totals.damageTakenBonusFlat) || 0);
    if (damageTakenBonusFlat > 0) {
        incoming += damageTakenBonusFlat;
    }
    if (!afflictionDamage) {
        const nonAfflictionDamageTakenBonusFlat = Math.max(
            0,
            Number(totals.nonAfflictionDamageTakenBonusFlat) || 0
        );
        if (nonAfflictionDamageTakenBonusFlat > 0) {
            incoming += nonAfflictionDamageTakenBonusFlat;
        }
    }
    if (incoming > 0) {
        // Affliction damage-over-time often carries no class list, but still counts as affliction here.
        const classScopedTargetTotals = getTargetClassScopedDamageModifiers(targetState,
            afflictionDamage && !hasSkillClass(skillClasses, 'affliction')
                ? [...skillClasses, 'Affliction'] : skillClasses);
        incoming += Math.max(0, Number(classScopedTargetTotals.damageTakenBonusFlat) || 0);
    }
    const standardPercentReduction = ignoreDamageReduction || afflictionDamage
        ? 0
        : cannotReduceDamage
        ? 0
        : Math.min(100, Math.max(0, Number(totals.damageReductionPercent) || 0));
    let afterStandardPercent = incoming * (1 - standardPercentReduction / 100);
    const percentMitigationStateMap = context?.percentMitigationStateMap;
    const percentMitigationStateKey = context?.percentMitigationStateKey;
    if (
        standardPercentReduction > 0 &&
        percentMitigationStateMap instanceof Map &&
        percentMitigationStateKey
    ) {
        const existing = percentMitigationStateMap.get(`standard:${percentMitigationStateKey}`);
        const state =
            existing && typeof existing === 'object'
                ? existing
                : { gross: 0, prevented: 0, percent: standardPercentReduction };
        const stablePercent = Math.max(
            0,
            Math.min(100, Number(state.percent) || standardPercentReduction)
        );
        const nextGross = Math.max(0, Number(state.gross) || 0) + incoming;
        const targetPreventedTotal = Math.round(nextGross * (stablePercent / 100));
        const preventedThisHit = Math.max(
            0,
            targetPreventedTotal - Math.max(0, Number(state.prevented) || 0)
        );
        afterStandardPercent = Math.max(0, incoming - preventedThisHit);
        state.gross = nextGross;
        state.prevented = Math.max(0, Number(state.prevented) || 0) + preventedThisHit;
        state.percent = stablePercent;
        percentMitigationStateMap.set(`standard:${percentMitigationStateKey}`, state);
    }
    const unpierceablePercentReduction = cannotReduceDamage || afflictionDamage
        ? 0
        : Math.min(100, Math.max(0, Number(totals.unpierceableDamageReductionPercent) || 0));
    let afterPercent = afterStandardPercent * (1 - unpierceablePercentReduction / 100);
    if (
        unpierceablePercentReduction > 0 &&
        percentMitigationStateMap instanceof Map &&
        percentMitigationStateKey
    ) {
        const existing = percentMitigationStateMap.get(`unpierceable:${percentMitigationStateKey}`);
        const state =
            existing && typeof existing === 'object'
                ? existing
                : { gross: 0, prevented: 0, percent: unpierceablePercentReduction };
        const stablePercent = Math.max(
            0,
            Math.min(100, Number(state.percent) || unpierceablePercentReduction)
        );
        const nextGross = Math.max(0, Number(state.gross) || 0) + afterStandardPercent;
        const targetPreventedTotal = Math.round(nextGross * (stablePercent / 100));
        const preventedThisHit = Math.max(
            0,
            targetPreventedTotal - Math.max(0, Number(state.prevented) || 0)
        );
        afterPercent = Math.max(0, afterStandardPercent - preventedThisHit);
        state.gross = nextGross;
        state.prevented = Math.max(0, Number(state.prevented) || 0) + preventedThisHit;
        state.percent = stablePercent;
        percentMitigationStateMap.set(`unpierceable:${percentMitigationStateKey}`, state);
    }
    const baseGeneralMitigation =
        ignoreDamageReduction || cannotReduceDamage || afflictionDamage
            ? 0
            : Math.max(0, Number(totals.damageReductionFlat) || 0);
    // Damage reduction against one damage type (Physical or Chakra) shares the per-turn budget.
    const isChakraDamage = hasSkillClass(skillClasses, 'chakra');
    const basePhysicalMitigation =
        ignoreDamageReduction || cannotReduceDamage || afflictionDamage
            ? 0
            : (isPhysical ? Math.max(0, Number(totals.physicalDamageReductionFlat) || 0) : 0) +
              (isChakraDamage ? Math.max(0, Number(totals.chakraDamageReductionFlat) || 0) : 0);
    let appliedGeneralMitigation = baseGeneralMitigation;
    let appliedPhysicalMitigation = basePhysicalMitigation;
    const standardBudgetMap = turnMitigation?.standard || context?.standardMitigationBudgetMap;
    const standardBudgetKey = turnMitigationKey || context?.standardMitigationBudgetKey;
    if (standardBudgetMap instanceof Map && standardBudgetKey && !ignoreDamageReduction && !cannotReduceDamage) {
        const generalKey = `g:${standardBudgetKey}`;
        const physicalKey = `p:${standardBudgetKey}`;
        const generalBudget = standardBudgetMap.has(generalKey)
            ? Math.max(0, Number(standardBudgetMap.get(generalKey)) || 0)
            : baseGeneralMitigation;
        appliedGeneralMitigation = Math.min(generalBudget, afterPercent);
        standardBudgetMap.set(generalKey, Math.max(0, generalBudget - appliedGeneralMitigation));

        const remainingAfterGeneral = Math.max(0, afterPercent - appliedGeneralMitigation);
        const physicalBudget = standardBudgetMap.has(physicalKey)
            ? Math.max(0, Number(standardBudgetMap.get(physicalKey)) || 0)
            : basePhysicalMitigation;
        appliedPhysicalMitigation = Math.min(physicalBudget, remainingAfterGeneral);
        standardBudgetMap.set(physicalKey, Math.max(0, physicalBudget - appliedPhysicalMitigation));
    } else {
        appliedGeneralMitigation = Math.min(baseGeneralMitigation, afterPercent);
        appliedPhysicalMitigation = Math.min(
            basePhysicalMitigation,
            Math.max(0, afterPercent - appliedGeneralMitigation)
        );
    }
    const postStandardMitigation = Math.max(0, afterPercent - appliedGeneralMitigation - appliedPhysicalMitigation);
    const baseUnpierceableMitigation = cannotReduceDamage || afflictionDamage
        ? 0
        : Math.max(0, Number(totals.unpierceableDamageReductionFlat) || 0) +
          (isPhysical ? Math.max(0, Number(totals.unpierceablePhysicalDamageReductionFlat) || 0) : 0) +
          (isChakraDamage ? Math.max(0, Number(totals.unpierceableChakraDamageReductionFlat) || 0) : 0);
    let appliedUnpierceableMitigation = baseUnpierceableMitigation;
    const budgetMap = turnMitigation?.unpierceable || context?.unpierceableBudgetMap;
    const budgetKey = turnMitigationKey || context?.unpierceableBudgetKey;
    if (budgetMap instanceof Map && budgetKey) {
        const currentBudget = budgetMap.has(budgetKey)
            ? Math.max(0, Number(budgetMap.get(budgetKey)) || 0)
            : baseUnpierceableMitigation;
        appliedUnpierceableMitigation = Math.min(currentBudget, postStandardMitigation);
        budgetMap.set(budgetKey, Math.max(0, currentBudget - appliedUnpierceableMitigation));
    } else {
        appliedUnpierceableMitigation = Math.min(baseUnpierceableMitigation, postStandardMitigation);
    }
    const dealt = roundHpAmount(postStandardMitigation - appliedUnpierceableMitigation);
    const hpBeforeDamage = Math.max(0, Number(unit.hp) || 0);
    const hpAfterDamage = Math.max(contextualMinimumHp, hpBeforeDamage - dealt);
    const executeThreshold = Number.isFinite(context?.executeBelowHpThreshold)
        ? Math.max(0, Number(context.executeBelowHpThreshold)) : null;
    const lethalToAlly = dealt > 0 && hpBeforeDamage > 0 && !isUnitImmortal(unit) &&
        (hpAfterDamage <= 0 || (executeThreshold !== null && hpAfterDamage <= executeThreshold));
    if (lethalToAlly && !context?.skipAllySacrifice && context?.match && context?.targetUsername &&
        context?.sourceUsername !== context.targetUsername) {
        const allies = context.match.board?.[context.targetUsername] || [];
        const hakuSlot = allies.findIndex((ally) =>
            ally && ally !== unit && ally.alive !== false &&
            (ensureUnitStateShape(ally).statuses || []).some((status) =>
                isStatusActiveForMetadata(status, ally) &&
                status?.metadata?.passive === true &&
                status?.metadata?.sacrificeFirstLethalAllyAttack &&
                !status.metadata._sacrificeUsed
            )
        );
        if (hakuSlot >= 0) {
            const haku = allies[hakuSlot];
            const passive = ensureUnitStateShape(haku).statuses.find((status) =>
                isStatusActiveForMetadata(status, haku) &&
                status?.metadata?.passive === true &&
                status?.metadata?.sacrificeFirstLethalAllyAttack &&
                !status.metadata._sacrificeUsed
            );
            passive.metadata._sacrificeUsed = true;
            // Show that it happened: the passive reads as spent, and the saved ally carries a
            // marker until the end of their team's next turn.
            passive.metadata.spent = true;
            passive.metadata.tooltipText = `${passive.metadata.sourceSkillName || 'Sacrifice'} is spent: this character took a lethal attack in an ally's place. It won't trigger again.`;
            refreshDerivedStatusTooltips(ensureUnitStateShape(haku));
            applyStatus({
                targetState: ensureUnitStateShape(unit),
                statusId: 'sacrifice_saved',
                duration: 1,
                sourceSkillId: null,
                sourceUsername: context.targetUsername,
                sourceSlot: hakuSlot,
                metadata: {
                    helpful: true,
                    cannotBeCleansed: true,
                    statusIcon: passive.metadata.statusIcon || '',
                    sourceSkillName: passive.metadata.sourceSkillName || 'Sacrifice',
                    tooltipText: "An ally took a lethal attack in this character's place.",
                },
                fresh: false,
            });
            applyDamageToUnit(haku, dealt, {
                ...context,
                targetSlot: hakuSlot,
                skipAllySacrifice: true,
                ignoreDamageReduction: true,
                ignoreDestructibleDefense: true,
                damageDebugReason: 'Sacrifice',
            });
            return 0;
        }
    }
    unit.hp = Math.max(contextualMinimumHp, hpBeforeDamage - dealt);
    if (unit.hp < hpBeforeDamage) {
        const awakening = targetState.statuses.find((status) =>
            isStatusActiveForMetadata(status, unit) &&
            status?.metadata?.passive === true &&
            status?.metadata?.onFirstHpAtMost &&
            !status.metadata._onFirstHpAtMostTriggered &&
            unit.hp <= Math.max(0, Number(status.metadata.onFirstHpAtMost.threshold) || 0)
        );
        if (awakening) {
            awakening.metadata._onFirstHpAtMostTriggered = true;
            applyHealToUnit(unit, Math.max(0, Number(awakening.metadata.onFirstHpAtMost.heal) || 0));
            const awakenedStatus = awakening.metadata.onFirstHpAtMost.applyStatusToSelf;
            if (awakenedStatus?.statusId) {
                applyStatus({
                    targetState,
                    statusId: awakenedStatus.statusId,
                    duration: awakenedStatus.duration,
                    sourceSkillId: null,
                    sourceUsername: context?.targetUsername || null,
                    sourceSlot: Number.isInteger(unit.slot) ? unit.slot
                        : Number.isInteger(context?.targetSlot) ? context.targetSlot : null,
                    metadata: markFromPassive(awakenedStatus.metadata),
                    fresh: false,
                });
            }
            if (context?.match && context?.targetUsername) {
                const chakraCount = Math.max(0, Number(awakening.metadata.onFirstHpAtMost.randomChakra) || 0);
                for (let i = 0; i < chakraCount; i += 1) {
                    const chakraType = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                    applyChakraGainToMatch({
                        match: context.match, username: context.targetUsername, chakraType, amount: 1,
                    });
                }
            }
        }
    }
    const healthDamage = Math.max(0, hpBeforeDamage - unit.hp);
    if (dealt > 0 && context?.match && context?.targetUsername) {
        // Character Rules: "when the owner takes damage".
        const damagedSlot = (context.match.board?.[context.targetUsername] || []).indexOf(unit);
        if (damagedSlot >= 0) {
            ruleRunner().fireUnit({ match: context.match, event: 'damaged', username: context.targetUsername,
                slot: damagedSlot, info: { amount: dealt, classes: skillClasses,
                    attackerUsername: context.sourceUsername || null,
                    attackerSlot: Number.isInteger(context.sourceSlot) ? context.sourceSlot : null } });
        }
    }
    if (dealt > 0) {
        targetState.snapshots.tookDamageThisTurn = true;
        (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, unit)) return;
            const key = status?.metadata?.onDamageStackMetadataKey;
            const amount = Math.max(0, Number(status?.metadata?.onDamageStackAmount) || 0);
            if (key && amount > 0) changeStatusMetadataStack(status, key, amount);
        });
    }
    if (dealt > 0 && context?.match && context?.targetUsername) {
        updateTeamPassiveAwakenings({ match: context.match, username: context.targetUsername });
    }
    if (dealt > 0 && unit.hp > 0 && context?.match && context?.targetUsername) {
        const rivalry = targetState.statuses.find((status) =>
            isStatusActiveForMetadata(status, unit) &&
            status.metadata?.passive === true &&
            status.metadata?.damageTakenInTurn?.threshold > 0
        )?.metadata?.damageTakenInTurn;
        if (rivalry && !targetState.snapshots.damageTakenInTurnTriggered) {
            targetState.snapshots.damageTakenInTurn =
                Math.max(0, Number(targetState.snapshots.damageTakenInTurn) || 0) + dealt;
            if (targetState.snapshots.damageTakenInTurn >= rivalry.threshold) {
                targetState.snapshots.damageTakenInTurnTriggered = true;
                applyStatus({
                    targetState, statusId: rivalry.defenseStatusId,
                    duration: rivalry.defenseDuration, sourceSkillId: null,
                    sourceUsername: context.targetUsername,
                    sourceSlot: Number.isInteger(context.targetSlot) ? context.targetSlot : null,
                    metadata: { helpful: true, destructibleDefensePoints: rivalry.defensePoints,
                        tooltipText: `Stubborn Rivalry: ${rivalry.defensePoints} destructible defense.` },
                    fresh: true,
                });
                applyStatus({
                    targetState, statusId: rivalry.attackStatusId,
                    duration: 99, sourceSkillId: null,
                    sourceUsername: context.targetUsername,
                    sourceSlot: Number.isInteger(context.targetSlot) ? context.targetSlot : null,
                    metadata: { helpful: true, nextAttackDamageBonusFlat: rivalry.nextAttackDamage,
                        tooltipText: `Stubborn Rivalry: next attack deals ${rivalry.nextAttackDamage} additional damage.` },
                    fresh: true,
                });
            }
        }
    }
    if (dealt > 0 && followupMark) {
        targetState.statuses = targetState.statuses.filter((status) => status !== followupMark);
    }
    if (dealt > 0) {
        setLastDamageDebug(targetState, dealt, context);
    }
    if (dealt > 0 && unit.alive !== false && context?.match && context?.sourceUsername &&
        context.sourceUsername !== context.targetUsername && Number.isInteger(context?.sourceSlot)) {
        const sourceUnit = context.match.board?.[context.sourceUsername]?.[context.sourceSlot] || null;
        const sourcePassive = sourceUnit?.alive !== false
            ? (Array.isArray(sourceUnit?.state?.statuses) ? sourceUnit.state.statuses : []).find((status) =>
                (Number(status?.remainingTurns) || 0) > 0 &&
                status?.metadata?.passive === true &&
                status?.metadata?.allyFollowupDamageMark?.statusId
            )
            : null;
        const mark = sourcePassive?.metadata?.allyFollowupDamageMark;
        if (mark && Array.isArray(mark.skillIds) && mark.skillIds.includes(context.sourceSkillId)) {
            applyStatus({
                targetState,
                statusId: mark.statusId,
                duration: Math.max(1, Number(mark.duration) || 1),
                sourceSkillId: context.sourceSkillId,
                sourceUsername: context.sourceUsername,
                sourceSlot: context.sourceSlot,
                metadata: markFromPassive({
                    harmful: true,
                    allyFollowupDamageBonus: Math.max(0, Number(mark.amount) || 0),
                    turnDurationAnchor: 'source_turn',
                    tooltipText: `The next damaging hit from another ally of ${sourcePassive.metadata.sourceSkillName || 'this character'} deals ${Math.max(0, Number(mark.amount) || 0)} additional damage.`,
                }),
                fresh: true,
            });
        }
    }
    if (dealt > 0) {
        const removeIds = new Set();
        (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, unit)) return;
            const ids = Array.isArray(status?.metadata?.removeStatusIdsOnNewDamage)
                ? status.metadata.removeStatusIdsOnNewDamage.filter((id) => typeof id === 'string' && id)
                : [];
            ids.forEach((id) => removeIds.add(id));
            if (!afflictionDamage) {
                const nonAfflictionIds = Array.isArray(status?.metadata?.removeStatusIdsOnNewNonAfflictionDamage)
                    ? status.metadata.removeStatusIdsOnNewNonAfflictionDamage.filter(
                          (id) => typeof id === 'string' && id
                      )
                    : [];
                nonAfflictionIds.forEach((id) => removeIds.add(id));
            }
        });
        if (removeIds.size > 0) {
            targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter(
                (status) => !removeIds.has(status?.id)
            );
            refreshDerivedStatusTooltips(targetState);
        }
        const executeThresholdFromStatus = (Array.isArray(targetState.statuses) ? targetState.statuses : []).reduce(
            (lowest, status) => {
                if (!isStatusActiveForMetadata(status, unit)) return lowest;
                const threshold = Number(status?.metadata?.executeBelowHpThreshold);
                if (!Number.isFinite(threshold) || threshold < 0) return lowest;
                return lowest === null ? threshold : Math.min(lowest, threshold);
            },
            null
        );
        const executeThresholdFromHit = Number.isFinite(context?.executeBelowHpThreshold)
            ? Math.max(0, Number(context.executeBelowHpThreshold)) : null;
        const executeThreshold = executeThresholdFromHit === null ? executeThresholdFromStatus
            : executeThresholdFromStatus === null ? executeThresholdFromHit
            : Math.max(executeThresholdFromHit, executeThresholdFromStatus);
        if (executeThreshold !== null && unit.hp <= executeThreshold && !isUnitImmortal(unit)) {
            unit.hp = 0;
            unit.alive = false;
        }
    }
    if (unit.hp <= 0) {
        unit.alive = false;
    }
    if (wasAlive && unit.alive === false && context?.match && context?.targetUsername) {
        triggerTeamMemberDeathHooks({
            match: context.match,
            deadUsername: context.targetUsername,
            deadSlot: targetSlotOf(unit, context),
        });
        triggerOwnerDeathHooks({
            unit,
            match: context.match,
            username: context.targetUsername,
            slot: targetSlotOf(unit, context),
        });
        triggerSourceKillHooks({
            match: context.match,
            sourceUsername: context?.sourceUsername || null,
            sourceSlot: Number.isInteger(context?.sourceSlot) ? context.sourceSlot : null,
            targetUsername: context.targetUsername,
            targetUnit: unit,
            sourceSkillId: context?.sourceSkillId || null,
            sourceSkillClasses: skillClasses,
        });
    }
    if (
        (dealt > 0 || damageForReflection > 0) &&
        !Boolean(context?.skipDamageReflection) &&
        context?.match &&
        context?.sourceUsername &&
        context?.targetUsername &&
        context.sourceUsername !== context.targetUsername &&
        Array.isArray(skillClasses) &&
        skillClasses.length > 0
    ) {
        const skillIsMental = hasSkillClass(skillClasses, 'mental');
        const sourceUnit = context?.match?.board?.[context.sourceUsername]?.[Number(context?.sourceSlot)] || null;
        if (sourceUnit && sourceUnit.alive !== false) {
            const reflectStatuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter((status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return false;
                const percent = Math.max(0, Number(status?.metadata?.reflectDamagePercent) || 0);
                if (percent <= 0) return false;
                if (skillIsMental && !Boolean(status?.metadata?.reflectDamageIncludeMental)) {
                    return false;
                }
                const excludeClasses = Array.isArray(status?.metadata?.reflectDamageExcludeSkillClasses)
                    ? status.metadata.reflectDamageExcludeSkillClasses
                          .map((entry) => normalizeSkillClassName(entry))
                          .filter(Boolean)
                    : [];
                if (
                    excludeClasses.length > 0 &&
                    excludeClasses.some((entry) => hasSkillClass(skillClasses, entry))
                ) {
                    return false;
                }
                const includeClasses = Array.isArray(status?.metadata?.reflectDamageSkillClassesAny)
                    ? status.metadata.reflectDamageSkillClassesAny
                          .map((entry) => normalizeSkillClassName(entry))
                          .filter(Boolean)
                    : [];
                if (
                    includeClasses.length > 0 &&
                    !includeClasses.some((entry) => hasSkillClass(skillClasses, entry))
                ) {
                    return false;
                }
                return true;
            });
            const reflectionBase = dealt > 0 ? dealt : damageForReflection;
            const reflectAmount = reflectStatuses.reduce((sum, status) => {
                const percent = Math.max(0, Number(status?.metadata?.reflectDamagePercent) || 0);
                return sum + Math.max(0, Math.floor((reflectionBase * percent) / 100));
            }, 0);
            if (reflectAmount > 0) {
                applyDamageToUnit(sourceUnit, reflectAmount, {
                    match: context.match,
                    sourceUsername: context.targetUsername,
                    sourceSlot: Number.isInteger(context?.targetSlot) ? context.targetSlot : null,
                    targetUsername: context.sourceUsername,
                    sourceSkillId: context?.sourceSkillId || null,
                    skillClasses: ['affliction'],
                    damageDebugLabel: 'Damage Reflect',
                    damageDebugReason: 'reflect',
                    skipDamageReflection: true,
                });
            }
        }
    }
    if (dealt > 0 && context?.match && context?.sourceUsername && context?.targetUsername) {
        const sourceUnit = context?.match?.board?.[context.sourceUsername]?.[Number(context?.sourceSlot)] || null;
        const sourceState = sourceUnit ? ensureUnitStateShape(sourceUnit) : null;
        const sourceSkillClasses = Array.isArray(context?.skillClasses) ? context.skillClasses : [];
        applyOnTeamMemberDamageTakenBonuses({
            match: context.match,
            actingUsername: context.sourceUsername,
            targetUnit: unit,
            targetUsername: context.targetUsername,
            targetSlot: Number.isInteger(context?.targetSlot) ? context.targetSlot : null,
            sourceSkillId: context?.sourceSkillId || null,
            sourceSkillClasses,
            sourceSlot: context?.sourceSlot ?? null,
            afflictionDamage: Boolean(context?.afflictionDamage),
        });
    }
    if (healthDamage > 0 && context?.match && context?.sourceUsername &&
        context.sourceUsername !== context?.targetUsername &&
        Number.isInteger(context?.sourceSlot) && context?.damageDebugReason !== 'reflect') {
        const sourceUnit = context.match.board?.[context.sourceUsername]?.[context.sourceSlot];
        if (sourceUnit && sourceUnit.alive !== false) {
            const sourceState = ensureUnitStateShape(sourceUnit);
            const lifestealPercent = sourceState.statuses.reduce((sum, status) =>
                sum + (status?.metadata?.passive === true && (Number(status?.remainingTurns) || 0) > 0
                    ? Math.max(0, Number(status.metadata.lifestealPercent) || 0) : 0), 0);
            if (lifestealPercent > 0) {
                applyDirectHpGainToUnit(sourceUnit, (healthDamage * lifestealPercent) / 100);
            }
        }
    }
    return dealt;
};

const applyPassiveStunDamage = ({
    match, sourceUsername, sourceSlot, sourceSkillId, targetUnit, targetUsername, targetSlot, statusId,
}) => {
    if (!match || !sourceUsername || !Number.isInteger(sourceSlot) ||
        !targetUnit || !targetUsername || targetUsername === sourceUsername || !statusId) return;
    const sourceUnit = match.board?.[sourceUsername]?.[sourceSlot];
    if (!sourceUnit || sourceUnit.alive === false) return;
    const sourceState = ensureUnitStateShape(sourceUnit);
    // Character Rules: "when the owner stuns an enemy" (the stun this skill placed has landed).
    // Only a stun counts: effects run this check for every status they place. A stun the target
    // turned into extra cost (stunsBecomeRandomCost) still landed.
    const stunLanded = ensureUnitStateShape(targetUnit).statuses.some((status) =>
        status.id === statusId && status.sourceUsername === sourceUsername &&
        status.sourceSlot === sourceSlot && (Number(status.remainingTurns) || 0) > 0 &&
        (isStunStatusMetadata(status.id, status.metadata) || Boolean(status.metadata?.stunLocksAsCost)));
    if (stunLanded) {
        ruleRunner().fireUnit({ match, event: 'ownerStuns', username: sourceUsername, slot: sourceSlot,
            info: { skillId: sourceSkillId || null, stunnedUsername: targetUsername, stunnedSlot: targetSlot } });
        countTeamStunForQuests({ match, username: sourceUsername, stunKey: [
            Number(match.economy?.turnCounts?.[sourceUsername]) || 0, sourceSlot, sourceSkillId || '',
            targetUsername, targetSlot].join('|') });
    }
    const passive = sourceState.statuses.find((status) =>
        isStatusActiveForMetadata(status, sourceUnit) &&
        status.metadata?.passive === true &&
        (Number(status.metadata?.piercingDamageOnStun) > 0 ||
            status.metadata?.nextSkillDamageBonusOnStun?.skillId)
    );
    if (!passive || !sourceSkillId) return;
    const piercingStunSkillIds = passive.metadata.piercingDamageOnStunSkillIds || [];
    const nextSkillBonus = passive.metadata.nextSkillDamageBonusOnStun;
    if (!piercingStunSkillIds.includes(sourceSkillId) && !nextSkillBonus?.skillId) return;
    const targetState = ensureUnitStateShape(targetUnit);
    const applied = targetState.statuses.some((status) =>
        status.id === statusId && status.sourceUsername === sourceUsername &&
        status.sourceSlot === sourceSlot && (Number(status.remainingTurns) || 0) > 0 &&
        (status.metadata?.cannotUseSkills || status.metadata?.cannotUseHarmfulSkills ||
            (Array.isArray(status.metadata?.cannotUseSkillClasses) &&
                status.metadata.cannotUseSkillClasses.length > 0))
    );
    if (!applied) return;
    if (nextSkillBonus?.skillId && Number(nextSkillBonus.amount) > 0) {
        applyStatus({
            targetState: sourceState,
            statusId: `${nextSkillBonus.skillId}_stun_bonus`,
            duration: 99,
            sourceSkillId,
            sourceUsername,
            sourceSlot,
            // Each stun adds to the bonus until the skill is used (Ino's Art of the Valentine).
            metadata: {
                helpful: true,
                skillDamageBonuses: { [nextSkillBonus.skillId]: Number(nextSkillBonus.amount) },
                mergeSkillDamageBonuses: true,
                stunBonusTotal: Number(nextSkillBonus.amount),
                mergeNumericAddKeys: ['stunBonusTotal'],
                removeSelfOnSkillUseSkillIds: [nextSkillBonus.skillId],
                ...(passive.metadata.statusIcon ? { statusIcon: passive.metadata.statusIcon } : {}),
                sourceSkillName: passive.metadata.sourceSkillName || '',
                tooltipTextTemplate: `${nextSkillBonus.skillName || 'This skill'} deals {stunBonusTotal} additional damage on its next use.`,
            },
            fresh: false,
        });
    }
    if (piercingStunSkillIds.includes(sourceSkillId) && Number(passive.metadata.piercingDamageOnStun) > 0) {
        applyDamageToUnit(targetUnit, Number(passive.metadata.piercingDamageOnStun), {
            match, sourceUsername, sourceSlot, sourceSkillId, targetUsername, targetSlot,
            ignoreDamageReduction: true, ignoreDestructibleDefense: true,
            skillClasses: [], damageDebugReason: 'stun passive',
        });
    }
};

// Mission tracking: health a unit actually regained from a heal.
const noteMissionHeal = (unit, healed) => {
    if (!(Number(healed) > 0)) return;
    const stats = getUnitMissionStats(unit);
    if (!stats) return;
    stats.healsReceived += 1;
    stats.healthReceived += Number(healed);
};

const applyHealToUnit = (unit, rawAmount, options = {}) => {
    const match = activeResolution?.match || null;
    const tower = towerHooksFor(match);
    if (!tower?.onHeal || !unit) {
        const healed = applyHealToUnitCore(unit, rawAmount, options);
        noteMissionHeal(unit, healed);
        return healed;
    }
    const hpBefore = Math.max(0, Number(unit.hp) || 0);
    const result = applyHealToUnitCore(unit, rawAmount, options);
    noteMissionHeal(unit, result);
    tower.onHeal({ match, unit, rawAmount, hpBefore, hpAfter: Math.max(0, Number(unit.hp) || 0) });
    return result;
};

const applyHealToUnitCore = (unit, rawAmount, { excludeStatusId = '' } = {}) => {
    if (!unit || unit.alive === false || isUnitBanished(unit)) return 0;
    const targetState = ensureUnitStateShape(unit);
    const totals = getStatusMetadataTotals(targetState);
    const baseHeal = Math.max(0, Number(rawAmount) || 0);
    const excludedBonus = excludeStatusId
        ? (targetState.statuses || []).reduce((sum, status) =>
            sum + (status?.id === excludeStatusId && (Number(status?.remainingTurns) || 0) > 0
                ? Math.max(0, Number(status?.metadata?.healReceivedBonusFlat) || 0) : 0), 0)
        : 0;
    const bonus = baseHeal > 0
        ? Math.max(0, totals.healReceivedBonusFlat - excludedBonus) : 0;
    const heal = roundHpAmount((baseHeal + bonus) * Math.max(0, Number(totals.healReceivedMultiplier) || 0));
    // A bleed ends when its holder is healed, even by a heal that doesn't remove afflictions.
    if (heal > 0) {
        (Array.isArray(targetState.statuses) ? targetState.statuses : [])
            .filter((status) => status?.metadata?.endsWhenHealed === true && (Number(status?.remainingTurns) || 0) > 0)
            .map((status) => status.id)
            .forEach((statusId) => consumeStatus(targetState, statusId));
    }
    const before = Number(unit.hp) || 0;
    const cap = Math.max(0, Number(unit?.hpCap) || DEFAULT_HP);
    unit.hp = Math.min(cap, before + heal);
    return Math.max(0, unit.hp - before);
};

const applyDirectHpGainToUnit = (unit, rawAmount) => {
    if (!unit || unit.alive === false || isUnitBanished(unit)) return 0;
    const gain = roundHpAmount(rawAmount);
    if (gain <= 0) return 0;
    const before = Number(unit.hp) || 0;
    const cap = Math.max(0, Number(unit?.hpCap) || DEFAULT_HP);
    unit.hp = Math.min(cap, before + gain);
    return Math.max(0, unit.hp - before);
};

const applyHealthStealToUnit = ({ targetUnit, sourceUnit, rawAmount, context = {} }) => {
    if (!targetUnit || !sourceUnit) {
        return applyDamageToUnit(targetUnit, rawAmount, {
            ...context,
            ignoreDamageReduction: true,
        });
    }
    const dealt = applyDamageToUnit(targetUnit, rawAmount, {
        ...context,
        ignoreDamageReduction: true,
    });
    if (dealt > 0) {
        applyDirectHpGainToUnit(sourceUnit, dealt);
    }
    return dealt;
};

const applyHealthLossToUnit = (unit, rawAmount, context = {}) => {
    const match = context?.match || activeResolution?.match || null;
    const tower = towerHooksFor(match);
    if (!tower?.onDamage || !unit) return applyHealthLossToUnitCore(unit, rawAmount, context);
    const hpBefore = Math.max(0, Number(unit.hp) || 0);
    const wasAlive = unit.alive !== false;
    const ddBefore = sumDestructibleDefense(unit);
    const result = applyHealthLossToUnitCore(unit, rawAmount, context);
    tower.onDamage({ match, unit, rawAmount, context: { ...context, healthLoss: true }, dealt: Math.max(0, hpBefore - (Number(unit.hp) || 0)),
        hpBefore, wasAlive, ddBefore, ddAfter: sumDestructibleDefense(unit) });
    return result;
};

const applyHealthLossToUnitCore = (unit, rawAmount, context = {}) => {
    if (!unit || unit.alive === false || isUnitBanished(unit)) return 0;
    const wasAlive = unit.alive !== false;
    const loss = roundHpAmount(rawAmount);
    if (loss <= 0) return 0;
    const before = Math.max(0, Number(unit.hp) || 0);
    const targetState = ensureUnitStateShape(unit);
    const contextualMinimumHp = getContextualMinimumHp(targetState, unit, context);
    unit.hp = Math.max(contextualMinimumHp, before - loss);
    if (unit.hp < before && context?.match && context?.targetUsername) {
        updateTeamPassiveAwakenings({ match: context.match, username: context.targetUsername });
    }
    setLastDamageDebug(targetState, loss, context);
    if (unit.hp <= 0) {
        unit.alive = false;
    }
    if (wasAlive && unit.alive === false && context?.match && context?.targetUsername) {
        triggerTeamMemberDeathHooks({
            match: context.match,
            deadUsername: context.targetUsername,
            deadSlot: targetSlotOf(unit, context),
        });
        triggerOwnerDeathHooks({
            unit,
            match: context.match,
            username: context.targetUsername,
            slot: targetSlotOf(unit, context),
        });
        triggerSourceKillHooks({
            match: context.match,
            sourceUsername: context?.sourceUsername || null,
            sourceSlot: Number.isInteger(context?.sourceSlot) ? context.sourceSlot : null,
            targetUsername: context.targetUsername,
            targetUnit: unit,
            sourceSkillId: context?.sourceSkillId || null,
            sourceSkillClasses: Array.isArray(context?.skillClasses) ? context.skillClasses : [],
        });
    }
    return Math.max(0, before - unit.hp);
};

const applyHealthCapLossToUnit = (unit, rawAmount, context = {}) => {
    if (!unit || unit.alive === false || isUnitBanished(unit)) return 0;
    const wasAlive = unit.alive !== false;
    const loss = roundHpAmount(rawAmount);
    if (loss <= 0) return 0;
    const beforeCap = Math.max(0, Number(unit.hpCap) || DEFAULT_HP);
    const nextCap = Math.max(0, beforeCap - loss);
    unit.hpCap = nextCap;
    const hpBeforeClamp = Math.max(0, Number(unit.hp) || 0);
    if (hpBeforeClamp > nextCap) {
        unit.hp = nextCap;
        if (context?.match && context?.targetUsername) {
            updateTeamPassiveAwakenings({ match: context.match, username: context.targetUsername });
        }
        if (unit.hp <= 0) {
            unit.alive = false;
        }
    }
    if (wasAlive && unit.alive === false && context?.match && context?.targetUsername) {
        triggerTeamMemberDeathHooks({
            match: context.match,
            deadUsername: context.targetUsername,
            deadSlot: targetSlotOf(unit, context),
        });
        triggerOwnerDeathHooks({
            unit,
            match: context.match,
            username: context.targetUsername,
            slot: targetSlotOf(unit, context),
        });
        triggerSourceKillHooks({
            match: context.match,
            sourceUsername: context?.sourceUsername || null,
            sourceSlot: Number.isInteger(context?.sourceSlot) ? context.sourceSlot : null,
            targetUsername: context.targetUsername,
            targetUnit: unit,
            sourceSkillId: context?.sourceSkillId || null,
            sourceSkillClasses: Array.isArray(context?.skillClasses) ? context.skillClasses : [],
        });
    }
    return Math.max(0, beforeCap - nextCap);
};

// removeStatusIdsFromEnemyOnBreak: when a defense breaks (from damage or from "destroy destructible
// defense"), the listed statuses end on the defense owner's enemies. Only the copies placed by the
// same caster as the defense end: another character's own copy of a status with that name stays.
// A status saved without a caster is still removed, as before.
const removeLinkedEnemyStatusesOnBreak = ({ match, ownerUsername, ownerUnit, status, statusIds }) => {
    if (!match?.board || !ownerUsername || !Array.isArray(statusIds) || !statusIds.length) return;
    const ownerSlot = (match.board[ownerUsername] || []).indexOf(ownerUnit);
    const caster = status?.sourceUsername
        ? { username: status.sourceUsername, slot: status.sourceSlot }
        : { username: ownerUsername, slot: ownerSlot };
    const placedByCaster = (entry) => !entry?.sourceUsername ||
        (entry.sourceUsername === caster.username && entry.sourceSlot === caster.slot);
    Object.keys(match.board).filter((username) => username !== ownerUsername).forEach((enemyUsername) => {
        (match.board[enemyUsername] || []).forEach((enemyUnit) => {
            if (!enemyUnit || enemyUnit.alive === false) return;
            const enemyState = ensureUnitStateShape(enemyUnit);
            enemyState.statuses = (enemyState.statuses || []).filter((entry) =>
                !(statusIds.includes(entry?.id) && placedByCaster(entry)));
        });
    });
};

const destroyAllDestructibleDefenseOnUnit = (unit, maxPoints = Infinity, context = {}) => {
    if (!unit || unit.alive === false) return 0;
    const targetState = ensureUnitStateShape(unit);
    const statuses = Array.isArray(targetState.statuses) ? targetState.statuses : [];
    let removedPoints = 0;
    let remainingBudget = Math.max(0, Number(maxPoints) || 0);
    if (maxPoints === Infinity) remainingBudget = Infinity;
    const removeIds = new Set();
    const applyOnBreakStatuses = [];
    const survivors = [];
    // defenseCannotBeDestroyedByEnemies: enemy effects that destroy destructible defense leave this
    // status's defense alone (damage still wears it down as usual).
    const byEnemy = context.byEnemy !== undefined ? Boolean(context.byEnemy)
        : Boolean(context.sourceUsername && context.targetUsername && context.sourceUsername !== context.targetUsername);
    statuses.forEach((status) => {
        const points = Math.max(0, Number(status?.metadata?.destructibleDefensePoints) || 0);
        if (points <= 0 || remainingBudget <= 0 || (byEnemy && status?.metadata?.defenseCannotBeDestroyedByEnemies)) {
            survivors.push(status);
            return;
        }
        const removed = Math.min(points, remainingBudget);
        removedPoints += removed;
        remainingBudget -= removed;
        if (removed < points) {
            survivors.push({ ...status, metadata: {
                ...status.metadata, destructibleDefensePoints: points - removed,
            } });
            return;
        }
        const removeStatusIdsOnBreak = Array.isArray(status?.metadata?.removeStatusIdsOnBreak)
            ? status.metadata.removeStatusIdsOnBreak.filter((id) => typeof id === 'string' && id)
            : [];
        removeStatusIdsOnBreak.forEach((id) => removeIds.add(id));
        if (context.match && context.sourceUsername && context.targetUsername &&
            context.sourceUsername !== context.targetUsername) {
            if (status?.metadata?.loseRandomChakraOnBreakByEnemy) {
                removeRandomChakraFromMatch({ match: context.match,
                    username: context.sourceUsername,
                    amount: reduceOutgoingChakraLoss({
                        match: context.match, sourceUsername: status?.sourceUsername,
                        sourceSlot: status?.sourceSlot, amount: 1,
                    }) });
            }
            const onBreakApplyStatusToSource = status?.metadata?.onBreakApplyStatusToSource;
            const sourceUnit = Number.isInteger(context.sourceSlot)
                ? context.match.board?.[context.sourceUsername]?.[context.sourceSlot] || null
                : null;
            if (onBreakApplyStatusToSource?.statusId && sourceUnit && sourceUnit.alive !== false) {
                applyStatus({ targetState: ensureUnitStateShape(sourceUnit),
                    statusId: onBreakApplyStatusToSource.statusId,
                    duration: onBreakApplyStatusToSource.duration,
                    sourceSkillId: status?.sourceSkillId || null,
                    sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    metadata: onBreakApplyStatusToSource.metadata || {}, fresh: false });
            }
            const removeStatusIdsFromEnemyOnBreak = Array.isArray(status?.metadata?.removeStatusIdsFromEnemyOnBreak)
                ? status.metadata.removeStatusIdsFromEnemyOnBreak : [];
            if (removeStatusIdsFromEnemyOnBreak.length > 0) {
                removeLinkedEnemyStatusesOnBreak({ match: context.match, ownerUsername: context.targetUsername,
                    ownerUnit: unit, status, statusIds: removeStatusIdsFromEnemyOnBreak });
            }
        }
        const onBreakApplyStatusToSelf = status?.metadata?.onBreakApplyStatusToSelf;
        if (onBreakApplyStatusToSelf?.statusId) {
            applyOnBreakStatuses.push({
                statusId: onBreakApplyStatusToSelf.statusId,
                duration: onBreakApplyStatusToSelf.duration,
                sourceSkillId: status?.sourceSkillId || null,
                sourceUsername: status?.sourceUsername || null,
                sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                metadata: onBreakApplyStatusToSelf.metadata || {},
            });
        }
    });
    targetState.statuses = survivors.filter((entry) => !removeIds.has(entry?.id));
    applyOnBreakStatuses.forEach((statusConfig) => {
        applyStatus({
            targetState,
            statusId: statusConfig.statusId,
            duration: statusConfig.duration,
            sourceSkillId: statusConfig.sourceSkillId,
            sourceUsername: statusConfig.sourceUsername,
            sourceSlot: statusConfig.sourceSlot,
            metadata: statusConfig.metadata,
            fresh: false,
        });
    });
    if (removedPoints > 0) refreshDerivedStatusTooltips(targetState);
    return removedPoints;
};

const consumeOutgoingBarrierOnSource = ({
    match,
    sourceUsername,
    sourceSlot,
    amount,
    afflictionDamage = false,
}) => {
    const outgoingAmount = Math.max(0, Number(amount) || 0);
    if (
        outgoingAmount <= 0 ||
        afflictionDamage ||
        !match ||
        !sourceUsername ||
        !Number.isInteger(sourceSlot)
    ) {
        return { amount: outgoingAmount, consumed: 0 };
    }
    const sourceUnit = match.board?.[sourceUsername]?.[Number(sourceSlot)] || null;
    if (!sourceUnit) {
        return { amount: outgoingAmount, consumed: 0 };
    }
    const sourceState = ensureUnitStateShape(sourceUnit);
    const statuses = Array.isArray(sourceState.statuses) ? sourceState.statuses : [];
    let remainingAmount = outgoingAmount;
    const removeIds = new Set();
    const applyOnBreakStatuses = [];
    const survivors = [];
    let changed = false;

    statuses.forEach((status) => {
        const points = Math.max(0, Number(status?.metadata?.barrierPoints) || 0);
        if (points <= 0 || remainingAmount <= 0) {
            survivors.push(status);
            return;
        }
        const absorbed = Math.min(remainingAmount, points);
        if (absorbed <= 0) {
            survivors.push(status);
            return;
        }
        remainingAmount -= absorbed;
        changed = true;
        const remainingPoints = points - absorbed;
        const nextMetadata = { ...(status.metadata || {}), barrierPoints: remainingPoints };
        if (remainingPoints <= 0) {
            const removeStatusIdsOnBreak = Array.isArray(status?.metadata?.removeStatusIdsOnBreak)
                ? status.metadata.removeStatusIdsOnBreak.filter((id) => typeof id === 'string' && id)
                : [];
            removeStatusIdsOnBreak.forEach((id) => removeIds.add(id));
            const onBreakApplyStatusToSelf = status?.metadata?.onBreakApplyStatusToSelf;
            if (onBreakApplyStatusToSelf?.statusId) {
                applyOnBreakStatuses.push({
                    statusId: onBreakApplyStatusToSelf.statusId,
                    duration: onBreakApplyStatusToSelf.duration,
                    sourceSkillId: status?.sourceSkillId || null,
                    sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    metadata: onBreakApplyStatusToSelf.metadata || {},
                });
            }
            return;
        }
        status.metadata = nextMetadata;
        survivors.push(status);
    });

    if (!changed) {
        return { amount: outgoingAmount, consumed: 0 };
    }

    sourceState.statuses = survivors.filter((entry) => !removeIds.has(entry?.id));
    applyOnBreakStatuses.forEach((statusConfig) => {
        applyStatus({
            targetState: sourceState,
            statusId: statusConfig.statusId,
            duration: statusConfig.duration,
            sourceSkillId: statusConfig.sourceSkillId,
            sourceUsername: statusConfig.sourceUsername,
            sourceSlot: statusConfig.sourceSlot,
            metadata: statusConfig.metadata,
            fresh: false,
        });
    });
    refreshDerivedStatusTooltips(sourceState);
    return {
        amount: remainingAmount,
        consumed: outgoingAmount - remainingAmount,
    };
};

const triggerTeamMemberDeathHooks = ({ match, deadUsername, deadSlot = null }) => {
    if (!match || !deadUsername) return;
    const teamUnits = Array.isArray(match.board?.[deadUsername]) ? match.board[deadUsername] : [];
    if (!teamUnits.length) return;

    teamUnits.forEach((teamUnit, teamSlot) => {
        if (!teamUnit || teamUnit.alive === false) return;
        if (Number.isInteger(deadSlot) && teamSlot === deadSlot) return;
        const teamState = ensureUnitStateShape(teamUnit);
        let changed = false;
        (Array.isArray(teamState.statuses) ? teamState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, teamUnit)) return;
            const metadata = status?.metadata || {};
            if (!Boolean(metadata.onTeamMemberDeathQueueTurnStartChoice)) return;
            const maxUses = Math.max(0, Number(metadata.turnStartChoiceMaxUses) || 0);
            const usesUsed = Math.max(0, Number(metadata.turnStartChoiceUsesUsed) || 0);
            if (maxUses > 0 && usesUsed >= maxUses) return;
            if (Boolean(metadata.turnStartChoiceQueued)) return;
            status.metadata = {
                ...metadata,
                turnStartChoiceQueued: true,
                turnStartChoiceQueuedTurnCount: Number(match?.economy?.turnCounts?.[deadUsername]) || 0,
            };
            changed = true;
        });
        if (changed) {
            refreshDerivedStatusTooltips(teamState);
        }
    });
};

const purgeTetheredStatusesOnSourceDeath = ({ match, sourceUsername, sourceSlot }) => {
    if (!match || !sourceUsername || !Number.isInteger(sourceSlot)) return;
    const endedByCasterDeath = [];
    const players = Array.isArray(match.players) ? match.players : [];
    players.forEach((player) => {
        const username = player?.username;
        if (!username) return;
        const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
        units.forEach((unit) => {
            if (!unit) return;
            const unitState = ensureUnitStateShape(unit);
            const initialCount = unitState.statuses.length;
            unitState.statuses = unitState.statuses.filter((status) => {
                if (!status) return false;
                const isFromSource =
                    status.sourceUsername === sourceUsername &&
                    Number.isInteger(status.sourceSlot) &&
                    status.sourceSlot === sourceSlot;
                if (!isFromSource) return true;
                const metadata = status.metadata || {};
                const ongoingClass =
                    typeof metadata.ongoingClass === 'string'
                        ? metadata.ongoingClass.trim().toLowerCase()
                        : '';
                // Every mark a passive leaves on another character ends with the passive's owner
                // (Hayate's Fair Fight), unless it says it outlasts them.
                const passiveMarkOnOther = Boolean(metadata.fromPassive) && !Boolean(metadata.keepAfterSourceDeath) &&
                    !(username === sourceUsername && units.indexOf(unit) === sourceSlot);
                const isTethered =
                    passiveMarkOnOther ||
                    ongoingClass === 'action' ||
                    ongoingClass === 'control' ||
                    Boolean(metadata.removeOnSourceDeath) ||
                    Boolean(metadata.endsOnSourceDeath) ||
                    Boolean(metadata.sourceDeathPurge) ||
                    Boolean(metadata.removeWhenSourceDies);
                if (isTethered) {
                    if (hasRules(status)) endedByCasterDeath.push(status);
                    return false;
                }
                return true;
            });
            // Character Rules: "when this status ends" (its caster died).
            endedByCasterDeath.splice(0).forEach((status) => {
                ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot: units.indexOf(unit), status,
                    info: { reason: 'casterDied' } });
            });
            if (unitState.statuses.length !== initialCount) {
                refreshDerivedStatusTooltips(unitState);
            }
        });
    });
};

// Keeps Lone Wolf's tooltip showing the bonus it currently grants. Display only: the damage
// itself is always computed live by getDeadAllyDamageBonus.
const syncDeadAllyBonusTooltips = (match, usernames = null) => {
    const board = match?.board;
    if (!board || typeof board !== 'object') return;
    (Array.isArray(usernames) ? usernames : Object.keys(board)).forEach((username) => {
        const team = Array.isArray(board[username]) ? board[username] : [];
        team.forEach((unit) => {
            if (!unit) return;
            const statuses = Array.isArray(unit.state?.statuses) ? unit.state.statuses : [];
            statuses.forEach((status) => {
                const config = status?.metadata?.damageBonusPerDeadAlly;
                if (!config || typeof status.metadata.tooltipTextTemplate !== 'string') return;
                const deadAllies = team.filter((ally) => ally && ally !== unit && ally.alive === false).length;
                const bonus = deadAllies * Math.max(0, Number(config.amount) || 0);
                status.metadata = { ...status.metadata, deadAllyDamageBonus: bonus };
                status.metadata.tooltipText = renderTooltipTemplate(status.metadata.tooltipTextTemplate, status.metadata);
            });
        });
    });
};

const triggerOwnerDeathHooks = ({ unit, match, username, slot }) => {
    if (!unit || !match || !username || !Number.isInteger(slot)) return;
    syncDeadAllyBonusTooltips(match, [username]);
    const targetState = ensureUnitStateShape(unit);
    let changed = false;
    (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
        if (!isStatusActiveForMetadata(status, unit)) return;
        const metadata = status?.metadata || {};
        const onOwnerDeathApplyStatusToSelf = metadata?.onOwnerDeathApplyStatusToSelf;
        if (!onOwnerDeathApplyStatusToSelf?.statusId) return;
        if (Boolean(metadata?._onOwnerDeathTriggered)) return;
        metadata._onOwnerDeathTriggered = true;
        status.metadata = metadata;
        const reviveToHp = Number(metadata?.onOwnerDeathReviveToHp);
        if (Number.isFinite(reviveToHp) && reviveToHp > 0) {
            reviveUnitToHp(unit, reviveToHp);
        }
        applyStatus({
            targetState,
            statusId: onOwnerDeathApplyStatusToSelf.statusId,
            duration: onOwnerDeathApplyStatusToSelf.duration,
            sourceSkillId: status?.sourceSkillId || null,
            sourceUsername: status?.sourceUsername || null,
            sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
            metadata: onOwnerDeathApplyStatusToSelf.metadata || {},
            fresh: false,
        });
        changed = true;
    });
    if (unit.alive === false) {
        (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
            const gain = status?.metadata?.onOwnerDeathGainTeamChakra;
            const amount = Math.max(0, Number(gain?.amount) || 0);
            if (!amount || status.metadata._onOwnerDeathChakraGranted) return;
            status.metadata._onOwnerDeathChakraGranted = true;
            const chakraType = String(gain.chakraType || 'random').trim().toLowerCase();
            for (let i = 0; i < amount; i += 1) {
                applyChakraGainToMatch({
                    match, username, amount: 1,
                    chakraType: chakraType === 'random' ? pickRandomEntry(chakraTypes) : chakraType,
                });
            }
        });
        (match.players || []).forEach((player) => {
            const sourceUsername = player?.username;
            if (!sourceUsername || sourceUsername === username) return;
            (match.board?.[sourceUsername] || []).forEach((sourceUnit, sourceSlot) => {
                if (!sourceUnit || sourceUnit.alive === false) return;
                const sourceState = ensureUnitStateShape(sourceUnit);
                (sourceState.statuses || []).forEach((sourceStatus) => {
                    if (!isStatusActiveForMetadata(sourceStatus, sourceUnit)) return;
                    const config = sourceStatus?.metadata?.onEnemyDeathDelayedDamage;
                    const amount = Math.max(0, Number(config?.amount) || 0);
                    const healAmount = Math.max(0, Number(sourceStatus?.metadata?.onEnemyDeathHealSelfAmount) || 0);
                    if (healAmount > 0) applyHealToUnit(sourceUnit, healAmount);
                    if (!amount) return;
                    const thrallStatusId = `frozen_thrall_${sourceUsername}_${sourceSlot}`;
                    applyStatus({
                        targetState,
                        statusId: thrallStatusId,
                        duration: 99,
                        sourceSkillId: sourceStatus?.sourceSkillId || null,
                        sourceUsername,
                        sourceSlot,
                        metadata: {
                            helpful: false,
                            statusIcon: config?.icon || sourceStatus?.metadata?.statusIcon || '',
                            tooltipText: 'Frozen Thrall shatters at the start of the next turn.',
                        },
                        fresh: false,
                    });
                    match.pendingFrozenThralls = match.pendingFrozenThralls || [];
                    match.pendingFrozenThralls.push({
                        sourceUsername, sourceSlot, deadUsername: username, deadSlot: slot,
                        statusId: thrallStatusId, amount,
                        skillClasses: Array.isArray(config?.skillClasses) ? config.skillClasses : ['Chakra'],
                    });
                });
            });
        });
        (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, unit)) return;
            const reward = status?.metadata?.onMarkedTargetDeathGainChakra;
            if (!reward || status.metadata._markedTargetDeathRewardClaimed) return;
            if (!status.sourceUsername || status.sourceUsername === username || !Number.isInteger(status.sourceSlot)) return;
            const sourceUnit = match.board?.[status.sourceUsername]?.[status.sourceSlot] || null;
            if (!sourceUnit || sourceUnit.alive === false) return;
            status.metadata._markedTargetDeathRewardClaimed = true;
            const amount = Math.max(0, Number(reward.amount) || 0);
            for (let i = 0; i < amount; i += 1) {
                const pick = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                applyChakraGainToMatch({ match, username: status.sourceUsername, chakraType: pick, amount: 1 });
            }
        });
        // Character Rules, once per death: "when a unit dies" for the fallen unit and everyone
        // else, and "when this status ends" for the statuses the fallen unit held.
        if (!targetState.snapshots?.deathRulesFired) {
            targetState.snapshots = { ...(targetState.snapshots || {}), deathRulesFired: true };
            const deathInfo = { dyingUsername: username, dyingSlot: slot };
            ruleRunner().fireUnit({ match, event: 'unitDies', username, slot, info: deathInfo });
            ruleRunner().fireBoard({ match, event: 'unitDies', info: deathInfo });
            [...(Array.isArray(targetState.statuses) ? targetState.statuses : [])].forEach((status) => {
                if (!isStatusActiveForMetadata(status, unit) || !hasRules(status)) return;
                ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot, status, info: { reason: 'ownerDied' } });
            });
        }
        // A mark that ends its source's linked statuses when it expires (Devour's guard) ends them
        // when the marked unit dies too.
        (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
            const linkedIds = Array.isArray(status?.metadata?.endSourceStatusIdsOnExpire)
                ? status.metadata.endSourceStatusIdsOnExpire : [];
            if (!linkedIds.length || !status.sourceUsername || !Number.isInteger(status.sourceSlot)) return;
            const sourceUnit = match.board?.[status.sourceUsername]?.[status.sourceSlot] || null;
            if (!sourceUnit) return;
            const sourceState = ensureUnitStateShape(sourceUnit);
            const before = sourceState.statuses.length;
            sourceState.statuses = sourceState.statuses.filter((entry) => !linkedIds.includes(entry?.id));
            if (sourceState.statuses.length !== before) refreshDerivedStatusTooltips(sourceState);
        });
        purgeTetheredStatusesOnSourceDeath({ match, sourceUsername: username, sourceSlot: slot });
    }
    if (changed) {
        refreshDerivedStatusTooltips(targetState);
    }
};

const triggerSourceKillHooks = ({
    match,
    sourceUsername,
    sourceSlot = null,
    targetUsername = null,
    targetUnit = null,
    sourceSkillId = null,
    sourceSkillClasses = [],
}) => {
    if (!match || !sourceUsername || !Number.isInteger(sourceSlot)) return;
    const sourceUnit = match.board?.[sourceUsername]?.[Number(sourceSlot)] || null;
    // Mission tracking: an enemy this unit defeated (counted even if the killer fell too).
    const killedUnit = targetUnit;
    if (killedUnit && targetUsername && targetUsername !== sourceUsername) {
        const killerStats = getUnitMissionStats(sourceUnit);
        if (killerStats) killerStats.kills.push(Number(killedUnit.rosterIndex));
    }
    if (!sourceUnit || sourceUnit.alive === false) return;
    const sourceState = ensureUnitStateShape(sourceUnit);
    // Character Rules: "when the owner kills a unit".
    ruleRunner().fireUnit({ match, event: 'ownerKills', username: sourceUsername, slot: sourceSlot,
        info: { skillId: sourceSkillId || null, classes: sourceSkillClasses || [],
            relation: sourceUsername === targetUsername ? 'ally' : 'enemy' } });
    (Array.isArray(sourceState.statuses) ? sourceState.statuses : []).forEach((status) => {
        if (!isStatusActiveForMetadata(status, sourceUnit)) return;
        const metadata = status?.metadata || {};
        const targetRelation =
            typeof metadata.onOwnerKillTargetRelation === 'string'
                ? metadata.onOwnerKillTargetRelation.trim().toLowerCase()
                : 'any';
        if (targetRelation === 'enemy' && sourceUsername === targetUsername) return;
        if (targetRelation === 'ally' && sourceUsername !== targetUsername) return;
        const skillIdFilter = Array.isArray(metadata.onOwnerKillSourceSkillIdsAny)
            ? metadata.onOwnerKillSourceSkillIdsAny.filter((entry) => typeof entry === 'string' && entry)
            : [];
        if (skillIdFilter.length > 0 && !skillIdFilter.includes(sourceSkillId || '')) {
            return;
        }
        const classFilter = Array.isArray(metadata.onOwnerKillSourceSkillClassesAny)
            ? metadata.onOwnerKillSourceSkillClassesAny
                  .map((entry) => normalizeSkillClassName(entry))
                  .filter(Boolean)
            : [];
        if (
            classFilter.length > 0 &&
            !classFilter.some((entry) => hasSkillClass(sourceSkillClasses, entry))
        ) {
            return;
        }
        const healAmount = Math.max(0, Number(metadata.onOwnerKillHealSelfAmount) || 0);
        if (healAmount > 0) {
            applyHealToUnit(sourceUnit, healAmount);
        }
        const gainChakraConfig =
            metadata?.onOwnerKillGainChakra && typeof metadata.onOwnerKillGainChakra === 'object'
                ? metadata.onOwnerKillGainChakra
                : null;
        if (gainChakraConfig?.chakraType) {
            const chakraAmount = Math.max(0, Number(gainChakraConfig.amount) || 0);
            if (chakraAmount > 0) {
                const chakraType = String(gainChakraConfig.chakraType).trim().toLowerCase();
                if (chakraType === 'random') {
                    for (let i = 0; i < chakraAmount; i += 1) {
                        const pick = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                        applyChakraGainToMatch({
                            match,
                            username: sourceUsername,
                            chakraType: pick,
                            amount: 1,
                        });
                    }
                } else {
                    applyChakraGainToMatch({
                        match,
                        username: sourceUsername,
                        chakraType,
                        amount: chakraAmount,
                    });
                }
            }
        }
        const applyStatusToSelf = metadata.onOwnerKillApplyStatusToSelf;
        const extraUse = metadata.onOwnerKillGrantSkillUse;
        if (extraUse?.skillId && Number(extraUse.amount) > 0) {
            sourceState.bonusSkillUses = sourceState.bonusSkillUses || {};
            sourceState.bonusSkillUses[extraUse.skillId] =
                Math.max(0, Number(sourceState.bonusSkillUses[extraUse.skillId]) || 0) +
                Math.max(0, Number(extraUse.amount) || 0);
        }
        if (applyStatusToSelf?.statusId) {
            applyStatus({
                targetState: sourceState,
                statusId: applyStatusToSelf.statusId,
                duration: applyStatusToSelf.duration,
                sourceSkillId: sourceSkillId || status?.sourceSkillId || null,
                sourceUsername,
                sourceSlot,
                metadata: isPassiveStatus(status) ? markFromPassive(applyStatusToSelf.metadata) : applyStatusToSelf.metadata || {},
                // fresh: the status survives the end of the turn it was gained in, so a 1-turn
                // effect lasts through the enemy's next turn.
                fresh: Boolean(applyStatusToSelf.fresh),
            });
        }
    });
};

const triggerOnEnemySkillTargetedBonuses = ({
    match,
    actingUsername,
    actorUnit,
    actorSlot = null,
    recipient,
    skill,
    damagingEffectOnly = false,
    triggeredGroupsThisCast = null,
}) => {
    if (!match || !actingUsername || !actorUnit || !recipient?.unit) return;
    if (!recipient.username || recipient.username === actingUsername) return;
    const targetUnit = recipient.unit;
    const targetState = ensureUnitStateShape(targetUnit);
    // Character Rules: "when an enemy uses a skill on the owner" ('attacker' is that enemy).
    const recipientSlot = Number.isInteger(recipient.slot) ? recipient.slot
        : (match.board?.[recipient.username] || []).indexOf(targetUnit);
    ruleRunner().fireUnit({ match, event: 'enemySkillOnOwner', username: recipient.username, slot: recipientSlot,
        info: {
            attackerUsername: actingUsername,
            attackerSlot: Number.isInteger(actorSlot) ? actorSlot : (match.board?.[actingUsername] || []).indexOf(actorUnit),
            skillId: skill?.id || null, classes: skill?.classes || [], harmful: skillHasHarmfulEffects(skill),
            damagingPass: Boolean(damagingEffectOnly),
        } });
    (Array.isArray(targetState.statuses) ? targetState.statuses : []).forEach((status) => {
        if (!isStatusActiveForMetadata(status, targetUnit)) return;
        const metadata = status?.metadata || {};
        if (Boolean(metadata.onEnemySkillTargetedDamagingOnly) !== damagingEffectOnly) return;
        if (metadata.onEnemySkillTargetedUseStatusSource) {
            const sourceUnit = match.board?.[status.sourceUsername]?.[status.sourceSlot];
            if (!sourceUnit || sourceUnit.alive === false) return;
        }
        if (Boolean(metadata.onEnemySkillTargetedHarmfulOnly) && !skillHasHarmfulEffects(skill)) {
            return;
        }
        const classFilter = Array.isArray(metadata.onEnemySkillTargetedSkillClassesAny)
            ? metadata.onEnemySkillTargetedSkillClassesAny
                  .map((entry) => normalizeSkillClassName(entry))
                  .filter(Boolean)
            : [];
        if (classFilter.length > 0 && !classFilter.some((entry) => hasSkillClass(skill?.classes || [], entry))) {
            return;
        }
        const group = typeof metadata.onEnemySkillTargetedOncePerCastGroup === 'string'
            ? metadata.onEnemySkillTargetedOncePerCastGroup : '';
        if (group && triggeredGroupsThisCast instanceof Set) {
            const key = `${group}:${status.sourceUsername || recipient.username}:${status.sourceSlot ?? recipient.slot}`;
            if (triggeredGroupsThisCast.has(key)) return;
            triggeredGroupsThisCast.add(key);
        }
        const retaliateDamage = Math.max(0, Number(metadata.onEnemySkillTargetedDamageToSourceAmount) || 0);
        const retaliationUsername = metadata.onEnemySkillTargetedUseStatusSource
            ? status?.sourceUsername : recipient.username;
        const retaliationSlot = metadata.onEnemySkillTargetedUseStatusSource
            ? status?.sourceSlot : recipient.slot;
        if (retaliateDamage > 0) {
            applyDamageToUnit(actorUnit, retaliateDamage, {
                match,
                sourceUsername: retaliationUsername,
                sourceSlot: Number.isInteger(retaliationSlot) ? retaliationSlot : null,
                sourceSkillId: status?.sourceSkillId || null,
                targetUsername: actingUsername,
                targetSlot: Number.isInteger(actorSlot) ? actorSlot : null,
                damageDebugReason: 'targeted trigger',
                ignoreDamageReduction: Boolean(metadata.onEnemySkillTargetedDamageToSourceIgnoreDamageReduction),
                ignoreDestructibleDefense: Boolean(
                    metadata.onEnemySkillTargetedDamageToSourceIgnoreDestructibleDefense
                ),
                skillClasses: Array.isArray(metadata.onEnemySkillTargetedDamageToSourceSkillClasses)
                    ? metadata.onEnemySkillTargetedDamageToSourceSkillClasses
                    : [],
            });
        }
        const applyStatusToSource = metadata.onEnemySkillTargetedApplyStatusToSource;
        if (applyStatusToSource?.statusId) {
            applyStatus({
                targetState: ensureUnitStateShape(actorUnit),
                statusId: applyStatusToSource.statusId,
                duration: applyStatusToSource.duration,
                sourceSkillId: status?.sourceSkillId || null,
                sourceUsername: retaliationUsername,
                sourceSlot: Number.isInteger(retaliationSlot) ? retaliationSlot : null,
                metadata: applyStatusToSource.metadata || {},
                fresh: Boolean(applyStatusToSource.fresh),
            });
        }
    });
};

const reviveUnitToHp = (unit, rawAmount) => {
    if (!unit) return 0;
    const before = Math.max(0, Number(unit.hp) || 0);
    const cap = Math.max(1, Number(unit?.hpCap) || DEFAULT_HP);
    const amount = Math.max(1, Number(rawAmount) || 0);
    unit.alive = true;
    unit.hp = Math.min(cap, amount);
    return Math.max(0, unit.hp - before);
};

const selectTurnStartChoiceTarget = ({ match, actingUsername, choice = {} }) => {
    if (!match || !actingUsername || !choice || typeof choice !== 'object') return null;
    const teamUnits = Array.isArray(match.board?.[actingUsername]) ? match.board[actingUsername] : [];
    if (!teamUnits.length) return null;
    const targetStrategy =
        typeof choice?.targetStrategy === 'string' ? choice.targetStrategy.trim().toLowerCase() : '';
    const allies = teamUnits
        .map((unit, slot) => ({ unit, slot, username: actingUsername }))
        .filter((entry) => entry?.unit);

    const aliveAllies = allies.filter((entry) => entry.unit && entry.unit.alive !== false);
    const deadAllies = allies.filter((entry) => entry.unit && entry.unit.alive === false);
    const harmfulCountForUnit = (unit) => {
        const state = ensureUnitStateShape(unit);
        return (Array.isArray(state.statuses) ? state.statuses : []).reduce((sum, status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return sum;
            return sum + (Boolean(status?.metadata?.harmful) ? 1 : 0);
        }, 0);
    };

    if (targetStrategy === 'dead-ally-first' || targetStrategy === 'dead-ally-lowest-slot') {
        return deadAllies[0] || null;
    }
    if (targetStrategy === 'alive-ally-most-harmful') {
        const sorted = aliveAllies
            .slice()
            .sort((a, b) => {
                const harmA = harmfulCountForUnit(a.unit);
                const harmB = harmfulCountForUnit(b.unit);
                if (harmA !== harmB) return harmB - harmA;
                const hpA = Math.max(0, Number(a.unit?.hp) || 0);
                const hpB = Math.max(0, Number(b.unit?.hp) || 0);
                if (hpA !== hpB) return hpA - hpB;
                return a.slot - b.slot;
            });
        return sorted[0] || null;
    }
    if (targetStrategy === 'alive-ally-lowest-hp') {
        const sorted = aliveAllies
            .slice()
            .sort((a, b) => {
                const hpA = Math.max(0, Number(a.unit?.hp) || 0);
                const hpB = Math.max(0, Number(b.unit?.hp) || 0);
                if (hpA !== hpB) return hpA - hpB;
                return a.slot - b.slot;
            });
        return sorted[0] || null;
    }
    if (targetStrategy === 'alive-ally-first' || targetStrategy === 'single-ally') {
        return aliveAllies[0] || null;
    }
    return aliveAllies[0] || deadAllies[0] || null;
};

const queueTurnStartChoicePrompts = ({ match, startingUsername }) => {
    if (!match || !startingUsername) return null;
    if (!match.pendingTurns || typeof match.pendingTurns !== 'object') {
        match.pendingTurns = {};
    }
    const pending = match.pendingTurns[startingUsername];
    if (pending?.turnStartChoice?.options?.length > 0) {
        return pending.turnStartChoice;
    }

    const teamUnits = Array.isArray(match.board?.[startingUsername]) ? match.board[startingUsername] : [];
    for (let slot = 0; slot < teamUnits.length; slot += 1) {
        const unit = teamUnits[slot];
        if (!unit || unit.alive === false) continue;
        const state = ensureUnitStateShape(unit);
        const statuses = Array.isArray(state.statuses) ? state.statuses : [];
        for (const status of statuses) {
            if (!isStatusActiveForMetadata(status, unit)) continue;
            const metadata = status?.metadata || {};
            if (!Boolean(metadata.onTeamMemberDeathQueueTurnStartChoice)) continue;
            const maxUses = Math.max(0, Number(metadata.turnStartChoiceMaxUses) || 0);
            const usesUsed = Math.max(0, Number(metadata.turnStartChoiceUsesUsed) || 0);
            if (maxUses > 0 && usesUsed >= maxUses) continue;
            if (!Boolean(metadata.turnStartChoiceQueued)) continue;
            const options = Array.isArray(metadata.turnStartChoiceOptions)
                ? metadata.turnStartChoiceOptions
                      .map((choice) => {
                          if (!choice || typeof choice !== 'object') return null;
                          const key =
                              typeof choice.key === 'string' && choice.key.trim()
                                  ? choice.key.trim().toLowerCase()
                                  : '';
                          const label =
                              typeof choice.label === 'string' && choice.label.trim()
                                  ? choice.label.trim()
                                  : '';
                          if (!key || !label) return null;
                          return {
                              key,
                              label,
                              targetStrategy:
                                  typeof choice.targetStrategy === 'string'
                                      ? choice.targetStrategy.trim().toLowerCase()
                                      : '',
                              effect:
                                  choice.effect && typeof choice.effect === 'object'
                                      ? { ...choice.effect }
                                      : null,
                          };
                      })
                      .filter(Boolean)
                : [];
            if (!options.length) continue;
            const nextPending = pending && typeof pending === 'object' ? { ...pending } : {};
            nextPending.turnStartChoice = {
                actorSlot: slot,
                sourceSkillId: status?.sourceSkillId || null,
                sourceUsername: status?.sourceUsername || startingUsername,
                sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : slot,
                sourceStatusId: status?.id || null,
                promptText:
                    typeof metadata.turnStartChoicePromptText === 'string' &&
                    metadata.turnStartChoicePromptText.trim()
                        ? metadata.turnStartChoicePromptText.trim()
                        : 'Choose an effect.',
                options,
                maxUses: Math.max(0, Number(metadata.turnStartChoiceMaxUses) || 0),
                usesUsed: Math.max(0, Number(metadata.turnStartChoiceUsesUsed) || 0),
            };
            match.pendingTurns[startingUsername] = nextPending;
            return nextPending.turnStartChoice;
        }
    }
    return null;
};

const applyChakraGainToMatch = ({ match, username, chakraType, amount = 1 }) => {
    if (!match || !username) return 0;
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    const chakraGainBlocked = units.some((unit) => {
        if (!unit || unit.alive === false) return false;
        const state = ensureUnitStateShape(unit);
        return (Array.isArray(state.statuses) ? state.statuses : []).some(
            (status) => (Number(status?.remainingTurns) || 0) > 0 && Boolean(status?.metadata?.noChakraGain)
        );
    });
    if (chakraGainBlocked) return 0;

    const normalizedType =
        typeof chakraType === 'string' ? chakraType.trim().toLowerCase() : '';
    if (!chakraTypes.includes(normalizedType)) return 0;
    const gain = Math.max(0, Number(amount) || 0);
    if (gain <= 0) return 0;
    match.chakraPools = match.chakraPools || {};
    const pool = match.chakraPools[username] || createEmptyChakraCost();
    pool[normalizedType] = (Number(pool[normalizedType]) || 0) + gain;
    match.chakraPools[username] = pool;
    match.economy = match.economy || {};
    match.economy.lastChakraGain = match.economy.lastChakraGain || {};
    const prev = Array.isArray(match.economy.lastChakraGain[username])
        ? match.economy.lastChakraGain[username]
        : [];
    match.economy.lastChakraGain[username] = [...prev, normalizedType];
    return gain;
};

// Character Rules 'chakraRemoved': chakra that actually left an enemy's pool, credited to the
// unit whose effect removed or stole it (source: { username, slot }).
const noteChakraRemoved = (match, source, victimUsername, amount, stolen = false) => {
    if (!(amount > 0) || !source?.username || source.username === victimUsername || !Number.isInteger(source.slot)) return;
    fireSuccessEvent(match, 'chakraRemoved', { actorUsername: source.username, actorSlot: source.slot, amount, stolen });
};

// Removes chakra of one type (taijutsu, bloodline, ninjutsu, genjutsu) from a team, the way random
// removal does: from the pool first, then from chakra the team set aside to pay random costs.
const removeChakraFromMatch = ({ match, username, chakraType, amount = 1, source = null }) => {
    if (!match || !username || !chakraTypes.includes(chakraType)) return 0;
    const lossAmount = Math.max(0, Number(amount) || 0);
    match.chakraPools = match.chakraPools || {};
    const pool = match.chakraPools[username] || createEmptyChakraCost();
    const pending = match.pendingTurns?.[username];
    const randomAssignments = pending && pending.randomAssignments && typeof pending.randomAssignments === 'object'
        ? pending.randomAssignments : null;
    let removed = 0;
    for (let i = 0; i < lossAmount; i += 1) {
        if ((Number(pool[chakraType]) || 0) > 0) {
            pool[chakraType] -= 1;
            removed += 1;
            continue;
        }
        if (!randomAssignments || !((Number(randomAssignments[chakraType]) || 0) > 0)) break;
        randomAssignments[chakraType] -= 1;
        pending.unresolvedRandom = Math.max(0, (Number(pending.unresolvedRandom) || 0) + 1);
        match.pendingTurns[username] = pending;
        removed += 1;
    }
    match.chakraPools[username] = pool;
    noteChakraRemoved(match, source, username, removed);
    return removed;
};

const removeRandomChakraFromMatch = ({ match, username, amount = 1, source = null }) => {
    const removed = removeRandomChakraFromMatchCore({ match, username, amount });
    noteChakraRemoved(match, source, username, removed);
    return removed;
};

const removeRandomChakraFromMatchCore = ({ match, username, amount = 1 }) => {
    if (!match || !username) return 0;
    const lossAmount = Math.max(0, Number(amount) || 0);
    if (lossAmount <= 0) return 0;
    match.chakraPools = match.chakraPools || {};
    const pool = match.chakraPools[username] || createEmptyChakraCost();
    const pending = match.pendingTurns?.[username];
    const randomAssignments =
        pending && pending.randomAssignments && typeof pending.randomAssignments === 'object'
            ? pending.randomAssignments
            : null;
    let removed = 0;
    for (let i = 0; i < lossAmount; i += 1) {
        const available = chakraTypes.filter((type) => (Number(pool[type]) || 0) > 0);
        if (available.length) {
            const pick = available[Math.floor(Math.random() * available.length)];
            pool[pick] = Math.max(0, (Number(pool[pick]) || 0) - 1);
            removed += 1;
            continue;
        }
        const assigned = randomAssignments
            ? chakraTypes.filter((type) => (Number(randomAssignments[type]) || 0) > 0)
            : [];
        if (!assigned.length) break;
        const pick = assigned[Math.floor(Math.random() * assigned.length)];
        randomAssignments[pick] = Math.max(0, (Number(randomAssignments[pick]) || 0) - 1);
        if (pending) {
            pending.unresolvedRandom = Math.max(0, (Number(pending.unresolvedRandom) || 0) + 1);
            match.pendingTurns[username] = pending;
        }
        removed += 1;
    }
    match.chakraPools[username] = pool;
    return removed;
};

const cleanseHarmfulStatuses = (unit, count = 1) => {
    if (!unit || unit.alive === false) return 0;
    const targetState = ensureUnitStateShape(unit);
    const numericCount = Number(count);
    const maxCount = Number.isFinite(numericCount) && numericCount > 0 ? Math.floor(numericCount) : Infinity;
    let removed = 0;
    targetState.statuses = targetState.statuses.filter((status) => {
        if (removed >= maxCount) return true;
        const harmful = Boolean(status?.metadata?.harmful);
        if (!harmful) return true;
        if (Boolean(status?.metadata?.cannotBeCleansed)) return true;
        removed += 1;
        return false;
    });
    refreshDerivedStatusTooltips(targetState);
    return removed;
};

const cleanseEnemyAfflictionStatuses = (unit, ownerUsername, count = 0) => {
    if (!unit || unit.alive === false || !ownerUsername) return 0;
    const targetState = ensureUnitStateShape(unit);
    const numericCount = Number(count);
    const maxCount = Number.isFinite(numericCount) && numericCount > 0 ? Math.floor(numericCount) : Infinity;
    let removed = 0;
    targetState.statuses = targetState.statuses.filter((status) => {
        if (removed >= maxCount) return true;
        const sourceUsername = typeof status?.sourceUsername === 'string' ? status.sourceUsername : '';
        if (!sourceUsername || sourceUsername === ownerUsername) return true;
        if (!Boolean(status?.metadata?.afflictionDamage)) return true;
        if (Boolean(status?.metadata?.cannotBeCleansed)) return true;
        removed += 1;
        return false;
    });
    refreshDerivedStatusTooltips(targetState);
    return removed;
};

const getSkillByIndices = (characters, rosterIndex, skillIndex, actorState = null) =>
    resolveEffectiveSkill({ characters, rosterIndex, skillIndex, actorState });

const resolvePendingTurnSkills = (args = {}) => {
    const result = runWithActiveResolution(args?.match, () => resolveQueuedTurnSkills(args));
    // Catches revives as well as deaths.
    syncDeadAllyBonusTooltips(args?.match);
    return result;
};

const resolveQueuedTurnSkills = ({ match, actingUsername, characters }) => {
    if (!match || !actingUsername) return;
    syncLinkedStatuses(match);
    const pending = match.pendingTurns?.[actingUsername];
    if (!pending || !pending.queuedByActorSlot) return;

    const actorBoard = match.board?.[actingUsername] || [];
    const queueOrder = Array.isArray(pending.queueOrder) ? pending.queueOrder : [];
    const queuedActions = queueOrder
        .map((actorSlotRaw) => {
            const actorSlot = Number.parseInt(actorSlotRaw, 10);
            if (!Number.isInteger(actorSlot) || actorSlot < 0) return null;
            const queued = pending.queuedByActorSlot[String(actorSlot)];
            if (!queued) return null;
            return {
                actorSlot,
                skillIndex: queued.skillIndex,
                targetSelection: queued.targetSelection,
                classChoice: queued.classChoice,
                isAutoCast: false,
            };
        })
        .filter(Boolean);
    actorBoard.forEach((actorUnit, actorSlot) => {
        if (!actorUnit || actorUnit.alive === false || isUnitBanished(actorUnit)) return;
        const actorState = ensureUnitStateShape(actorUnit);
        const statuses = Array.isArray(actorState.statuses) ? actorState.statuses : [];
        statuses.forEach((status) => {
            if (!status || (Number(status?.remainingTurns) || 0) <= 0) return;
            const autoCastSkillId =
                typeof status?.metadata?.autoCastSkillId === 'string'
                    ? status.metadata.autoCastSkillId.trim()
                    : '';
            if (!autoCastSkillId) return;
            const actorCharacter = Number.isInteger(actorUnit?.rosterIndex)
                ? characters?.[actorUnit.rosterIndex]
                : null;
            const skillIndex = Array.isArray(actorCharacter?.skills)
                ? actorCharacter.skills.findIndex((entry) => entry?.id === autoCastSkillId)
                : -1;
            if (skillIndex < 0) return;
            const autoCastTarget =
                typeof status?.metadata?.autoCastTarget === 'string'
                    ? status.metadata.autoCastTarget.trim().toLowerCase()
                    : 'all-enemy';
            let targetSelection = [];
            if (autoCastTarget === 'self') {
                targetSelection = [{ username: actingUsername, slot: actorSlot }];
            }
            queuedActions.push({
                actorSlot,
                skillIndex,
                targetSelection,
                isAutoCast: true,
            });
        });
    });
    const turnMarker = `${actingUsername}:${Number(match?.economy?.turnCounts?.[actingUsername]) || 0}`;

    const turnMitigation = createTurnMitigation();
    turnMitigationByMatch.set(match, turnMitigation);
    const turnUnpierceableBudgetByRecipient = turnMitigation.unpierceable;
    const turnStandardMitigationBudgetByRecipient = turnMitigation.standard;
    const turnPercentMitigationStateByRecipient = new Map();

    // Tower matches: each skill that is actually used is reported once it has resolved.
    const towerTurn = towerHooksFor(match);
    let towerAction = null;
    const flushTowerAction = () => {
        if (towerAction && towerTurn?.afterSkill) towerTurn.afterSkill(towerAction);
        towerAction = null;
    };
    for (let queueIndex = 0; queueIndex < queuedActions.length; queueIndex += 1) {
        flushTowerAction();
        syncLinkedStatuses(match);
        const queued = queuedActions[queueIndex];
        const actorSlot = Number.parseInt(queued?.actorSlot, 10);
        if (!Number.isInteger(actorSlot) || actorSlot < 0) continue;

        const actorUnit = actorBoard[actorSlot];
        if (!actorUnit || actorUnit.alive === false || isUnitBanished(actorUnit)) continue;

        const actorState = ensureUnitStateShape(actorUnit);
        if (getStatusMetadataTotals(actorState).cannotUseSkills) continue;

        const baseSkill = Array.isArray(characters?.[actorUnit.rosterIndex]?.skills)
            ? characters[actorUnit.rosterIndex].skills[queued.skillIndex]
            : null;
        if (baseSkill?.hiddenFromSelectionViewer || baseSkill?.isHidden) continue;
        if (baseSkill?.requiresPreparation) continue;
        const skill = getSkillByIndices(characters, actorUnit.rosterIndex, queued.skillIndex, actorState);
        if (!skill) continue;
        const cooldownSkillId =
            skill?.useBaseSkillCooldown && baseSkill?.id ? baseSkill.id : skill.id || baseSkill?.id || null;
        if (!queued?.isAutoCast && cooldownSkillId && getSkillCooldownRemaining(actorState, cooldownSkillId) > 0) {
            continue;
        }
        if (isSkillIndexBlockedForActor(actorState, queued.skillIndex)) continue;
        // The skill being used, so a rule that resets its cooldown while it resolves ("if this skill
        // kills, its cooldown is refreshed") takes effect after the skill's own cooldown is set.
        if (activeResolution) activeResolution.skillInUse = { state: actorState, skillId: cooldownSkillId };

        const blockedByCannotUseHarmfulSkills =
            hasStatusMetadataFlag(actorState, 'cannotUseHarmfulSkills') && skillHasHarmfulEffects(skill);
        if (blockedByCannotUseHarmfulSkills) continue;
        if (hasStatusMetadataFlag(actorState, 'cannotUseHelpfulSkills') && !skillHasHarmfulEffects(skill)) {
            continue;
        }
        const blockedSkillClasses = new Set(
            (Array.isArray(actorState?.statuses) ? actorState.statuses : []).flatMap((status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return [];
                const blocked = status?.metadata?.cannotUseSkillClasses;
                if (!Array.isArray(blocked)) return [];
                return blocked
                    .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                    .filter(Boolean);
            })
        );
        if (
            blockedSkillClasses.size > 0 &&
            (Array.isArray(skill?.classes) ? skill.classes : []).some((entry) =>
                blockedSkillClasses.has(typeof entry === 'string' ? entry.trim().toLowerCase() : '')
            )
        ) {
            continue;
        }
        if (
            (hasStatusMetadataFlag(actorState, 'cannotUseNonMentalSkills') ||
                hasStatusMetadataFlag(actorState, 'cannotUseNonStrategicSkills')) &&
            !hasSkillClass(skill?.classes || [], 'strategic')
        ) {
            continue;
        }
        if (!doesActorSatisfySkillCondition(actorUnit, actorState, skill)) continue;
        const queuedCost = queued?.reservedSpecific && Number.isFinite(Number(queued?.requiredRandom))
            ? { reservedSpecific: queued.reservedSpecific, requiredRandom: queued.requiredRandom }
            : computeEffectiveEnergyCost({ skill, actorState });
        const paidChakraCount = queued?.isAutoCast ? 0 : chakraTypes.reduce(
            (sum, type) => sum + Math.max(0, Number(queuedCost.reservedSpecific?.[type]) || 0),
            Math.max(0, Number(queuedCost.requiredRandom) || 0)
        );
        if (!queued?.isAutoCast && isEnergyCostIncreased({ skill, actorState, cost: queuedCost })) {
            applyOnEnemyIncreasedCostSkillBonuses({ match, actingUsername });
        }
        if (towerTurn?.beforeSkill) {
            towerAction = towerTurn.beforeSkill({
                match, actingUsername, actorSlot, skill, paidChakraCount, cost: queuedCost,
                isAutoCast: Boolean(queued?.isAutoCast), characters, targetSelection: queued?.targetSelection || [],
            }) || null;
        }
        const ownerUseSkillTriggeredStatusIds = new Set();
        const skillIsMental = hasSkillClass(skill?.classes || [], 'mental');
        // Character Rules: "when the owner uses a skill".
        ruleRunner().fireUnit({ match, event: 'ownerUsesSkill', username: actingUsername, slot: actorSlot,
            info: { skillId: skill?.id || null, classes: skill?.classes || [], harmful: skillHasHarmfulEffects(skill) } });
        // Character Rules: "when the holder or an ally uses a skill" (Tsunade's Legendary Sannin).
        ruleRunner().fireBoard({ match, event: 'teamUsesSkill', usernames: [actingUsername],
            info: { actorUsername: actingUsername, actorSlot, skillId: skill?.id || null, skillName: skill?.name || '',
                classes: skill?.classes || [], harmful: skillHasHarmfulEffects(skill) } });
        (Array.isArray(actorState?.statuses) ? actorState.statuses : []).forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return;
            const ownerUseSkillClassesAny = Array.isArray(status?.metadata?.onOwnerUseSkillClassesAny)
                ? status.metadata.onOwnerUseSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            const ownerSkillMatchesClassFilter =
                ownerUseSkillClassesAny.length === 0 ||
                ownerUseSkillClassesAny.some((entry) => hasSkillClass(skill?.classes || [], entry));
            if (!ownerSkillMatchesClassFilter) return;
            const ownerUseSkillSelfDamage = Math.max(
                0,
                Number(status?.metadata?.onOwnerUseSkillSelfDamage) || 0
            ) + paidChakraCount * Math.max(
                0, Number(status?.metadata?.onOwnerUseChakraSpentAfflictionDamagePerChakra) || 0
            );
            if (ownerUseSkillSelfDamage > 0) {
                applyDamageToUnit(actorUnit, ownerUseSkillSelfDamage, {
                    match,
                    sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    sourceSkillId: status?.sourceSkillId || null,
                    targetUsername: actingUsername,
                    damageDebugReason: 'owner-use self damage',
                    afflictionDamage: Boolean(status?.metadata?.onOwnerUseChakraSpentAfflictionDamagePerChakra),
                    ignoreDamageReduction:
                        status?.metadata?.onOwnerUseSkillSelfDamageIgnoreDamageReduction === undefined
                            ? true
                            : Boolean(status?.metadata?.onOwnerUseSkillSelfDamageIgnoreDamageReduction),
                    ignoreDestructibleDefense:
                        status?.metadata?.onOwnerUseSkillSelfDamageIgnoreDestructibleDefense === undefined
                            ? true
                            : Boolean(status?.metadata?.onOwnerUseSkillSelfDamageIgnoreDestructibleDefense),
                });
                if (status?.id && Boolean(status?.metadata?.consumeOnOwnerUseSkillSelfDamage)) {
                    ownerUseSkillTriggeredStatusIds.add(status.id);
                }
            }
            const nonMentalTriggerDamage = Math.max(
                0,
                Number(status?.metadata?.onOwnerUseNonMentalSkillSelfDamage) || 0
            );
            if (nonMentalTriggerDamage > 0 && !skillIsMental) {
                applyDamageToUnit(actorUnit, nonMentalTriggerDamage, {
                    match,
                    sourceUsername: status?.sourceUsername || null,
                    targetUsername: actingUsername,
                    ignoreDamageReduction:
                        status?.metadata?.onOwnerUseNonMentalSkillSelfDamageIgnoreDamageReduction === undefined
                            ? true
                            : Boolean(
                                  status?.metadata?.onOwnerUseNonMentalSkillSelfDamageIgnoreDamageReduction
                              ),
                    ignoreDestructibleDefense:
                        status?.metadata?.onOwnerUseNonMentalSkillSelfDamageIgnoreDestructibleDefense === undefined
                            ? true
                            : Boolean(
                                  status?.metadata?.onOwnerUseNonMentalSkillSelfDamageIgnoreDestructibleDefense
                              ),
                });
                if (status?.id) ownerUseSkillTriggeredStatusIds.add(status.id);
            }
            if (!Boolean(status?.metadata?.onOwnerUseSkillTrigger)) return;
            const ownerUseSkillTriggerClassesAny = Array.isArray(status?.metadata?.onOwnerUseSkillClassesAny)
                ? status.metadata.onOwnerUseSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            const ownerUseSkillTriggerIdsAny = Array.isArray(status?.metadata?.onOwnerUseSkillIdsAny)
                ? status.metadata.onOwnerUseSkillIdsAny
                      .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
                      .filter(Boolean)
                : [];
            if (
                ownerUseSkillTriggerClassesAny.length > 0 &&
                !ownerUseSkillTriggerClassesAny.some((entry) => hasSkillClass(skill?.classes || [], entry))
            ) {
                return;
            }
            if (
                ownerUseSkillTriggerIdsAny.length > 0 &&
                !ownerUseSkillTriggerIdsAny.includes(skill?.id || '')
            ) {
                return;
            }
            if (Boolean(status?.metadata?.onOwnerUseSkillHarmfulOnly) && !skillHasHarmfulEffects(skill)) {
                return;
            }
            const removeStatusIdsOnOwnerUseSkill = Array.isArray(status?.metadata?.removeStatusIdsOnOwnerUseSkill)
                ? status.metadata.removeStatusIdsOnOwnerUseSkill.filter((id) => typeof id === 'string' && id)
                : [];
            removeStatusIdsOnOwnerUseSkill.forEach((id) => ownerUseSkillTriggeredStatusIds.add(id));
            if (status?.id && !Boolean(status?.metadata?.persistOnOwnerUseSkillTrigger)) {
                ownerUseSkillTriggeredStatusIds.add(status.id);
            }
            const sourceUnit =
                status?.sourceUsername && Number.isInteger(status?.sourceSlot)
                    ? match.board?.[status.sourceUsername]?.[Number(status.sourceSlot)] || null
                    : null;
            if (status?.metadata?.ownerUseTriggerRequiresLivingSource &&
                (!sourceUnit || sourceUnit.alive === false)) return;
            const enhancedBySourceStatusId =
                status?.metadata?.sharedFirstTriggerUnlessSourceStatusId;
            if (enhancedBySourceStatusId && sourceUnit &&
                !hasStatus(ensureUnitStateShape(sourceUnit), enhancedBySourceStatusId)) {
                (match.board?.[actingUsername] || []).forEach((teamUnit) => {
                    if (!teamUnit || teamUnit === actorUnit) return;
                    const teamState = ensureUnitStateShape(teamUnit);
                    teamState.statuses = teamState.statuses.filter((entry) =>
                        !(entry?.id === status.id &&
                            entry.sourceUsername === status.sourceUsername &&
                            entry.sourceSlot === status.sourceSlot));
                });
            }
            const healAmount = Math.max(0, Number(status?.metadata?.onOwnerUseSkillHealSourceAmount) || 0);
            if (healAmount > 0 && sourceUnit && sourceUnit.alive !== false) {
                applyHealToUnit(sourceUnit, healAmount);
            }
            const applyStatusToOwner = status?.metadata?.onOwnerUseSkillApplyStatusToOwner;
            if (applyStatusToOwner?.statusId) {
                const applyCondition = status?.metadata?.onOwnerUseSkillApplyStatusToOwnerCondition;
                if (
                    applyCondition &&
                    !doesEffectConditionMatch({
                        condition: applyCondition,
                        actorState,
                        targetState: actorState,
                        actorUnit,
                        targetUnit: actorUnit,
                        actorUsername: actingUsername,
                        targetUsername: actingUsername,
                    })
                ) {
                    return;
                }
                applyStatus({
                    targetState: actorState,
                    statusId: applyStatusToOwner.statusId,
                    duration: applyStatusToOwner.duration,
                    sourceSkillId: status?.sourceSkillId || null,
                    sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    metadata: applyStatusToOwner.metadata || {},
                    fresh: false,
                });
            }
            const ownerUseSkillEffects = Array.isArray(status?.metadata?.onOwnerUseSkillEffects)
                ? status.metadata.onOwnerUseSkillEffects.filter((effect) => effect && typeof effect === 'object')
                : [];
            if (ownerUseSkillEffects.length > 0) {
                applyTriggeredEffectsFromStatus({
                    effects: ownerUseSkillEffects,
                    match,
                    status,
                    targetUnit: actorUnit,
                    targetState: actorState,
                    targetUsername: actingUsername,
                    targetSlot: actorSlot,
                });
            }
        });
        if (ownerUseSkillTriggeredStatusIds.size > 0) {
            actorState.statuses = (Array.isArray(actorState.statuses) ? actorState.statuses : []).filter(
                (status) =>
                    !ownerUseSkillTriggeredStatusIds.has(status?.id) ||
                    Boolean(status?.metadata?.preserveOnOwnerUseSkillTrigger)
            );
        }

        const skillUsePassive = characters?.[actorUnit?.rosterIndex]?.passive;
        const randomDamage = skillUsePassive?.onSkillUseRandomEnemyDamage;
        const randomDamageAmount = Math.max(0, Number(randomDamage?.amount) || 0);
        if (randomDamageAmount > 0 && actorUnit.alive !== false &&
            actorState.statuses.some((status) => status?.metadata?.passive === true &&
                status?.metadata?.sourceSkillName === skillUsePassive.name &&
                (Number(status?.remainingTurns) || 0) > 0)) {
            const growth = actorState.statuses.find((status) =>
                status?.id === randomDamage.extraTriggersStatusId &&
                (Number(status?.remainingTurns) || 0) > 0);
            const extraTriggers = Math.max(0, Number(growth?.metadata?.extraTriggers) || 0);
            const enemyUsername = (match.players || []).find((player) =>
                player?.username && player.username !== actingUsername)?.username;
            for (let trigger = 0; trigger < 1 + extraTriggers; trigger += 1) {
                const enemies = (match.board?.[enemyUsername] || []).filter((unit) =>
                    unit && unit.alive !== false && !isUnitBanished(unit));
                if (enemies.length === 0) break;
                const enemy = enemies[Math.floor(Math.random() * enemies.length)];
                if (isUnitInvulnerableForSkill(enemy, ['Physical'])) continue;
                applyDamageToUnit(enemy, randomDamageAmount, {
                    match, sourceUsername: actingUsername, sourceSlot: actorSlot,
                    sourceSkillId: null, targetUsername: enemyUsername,
                    skillClasses: ['Physical'],
                    damageDebugReason: 'passive',
                });
            }
        }

        applyOnTeamMemberUseSkillBonuses({
            match,
            actorState,
            actingUsername,
            skill,
            skillIsMental,
        });
        applyOnEnemyTeamMemberUseSkillBonuses({
            match,
            actorState,
            actingUsername,
            actorUnit,
            skill,
            skillIsMental,
        });

        const effects = Array.isArray(skill.effects) ? skill.effects : [];
        if (!effects.length) continue;
        if (!doesActorSatisfySkillCondition(actorUnit, actorState, skill)) continue;
        const teamDefenseDamageBonus = actorBoard.reduce((sum, unit) => {
            if (!unit || unit.alive === false) return sum;
            return sum + Math.max(0, Number(
                characters?.[unit.rosterIndex]?.passive?.teamNonAfflictionDamageBonusWhileDestructibleDefense
            ) || 0);
        }, 0);
        const teamDefenseBonusAppliedTo = new Set();
        const hasDestructibleDefense = () => (actorState.statuses || []).some((status) =>
            (Number(status?.remainingTurns) || 0) > 0 &&
            (Number(status?.metadata?.destructibleDefensePoints) || 0) > 0
        );
        const ebisuMentor = actorBoard.find((unit) =>
            unit && unit.alive !== false &&
            characters?.[unit.rosterIndex]?.passive?.teamSkillCostDefense);
        const mentorConfig = ebisuMentor && characters[ebisuMentor.rosterIndex].passive.teamSkillCostDefense;
        if (mentorConfig && paidChakraCount >= Math.max(1, Number(mentorConfig.minimumCost) || 2)) {
            applyStatus({
                targetState: actorState,
                statusId: mentorConfig.statusId,
                duration: mentorConfig.duration,
                sourceUsername: actingUsername,
                sourceSlot: actorBoard.indexOf(ebisuMentor),
                metadata: { helpful: true, destructibleDefensePoints: mentorConfig.points,
                    tooltipTextTemplate: 'This character has {destructibleDefensePoints} destructible defense from Mentor Fundamentals.' },
                fresh: true,
            });
        }
        if (skill?.id) {
            const skillUses =
                actorState.skillUses && typeof actorState.skillUses === 'object' ? actorState.skillUses : {};
            skillUses[skill.id] = (Number(skillUses[skill.id]) || 0) + 1;
            const altId = skill.baseSkillId || skill.trackUsesForSkillId;
            if (altId && altId !== skill.id) {
                skillUses[altId] = (Number(skillUses[altId]) || 0) + 1;
            }
            actorState.skillUses = skillUses;
            actorState.totalSkillUseCount = (Number(actorState.totalSkillUseCount) || 0) + 1;
            // Mission tracking: one entry per use, with the skill's classes (Physical, Chakra...).
            const missionStats = getUnitMissionStats(actorUnit);
            if (missionStats) {
                missionStats.uses.push({
                    ids: altId && altId !== skill.id ? [skill.id, altId] : [skill.id],
                    classes: (Array.isArray(skill.classes) ? skill.classes : [])
                        .map((entry) => String(entry || '').toLowerCase().replace(/[^a-z]/g, ''))
                        .filter(Boolean),
                });
            }
            const newUseCount = skillUses[skill.id];
            actorState.statuses = (Array.isArray(actorState.statuses) ? actorState.statuses : []).filter(
                (existingStatus) => {
                    const rawRules = existingStatus?.metadata?.removeSelfOnSkillUseCount;
                    const rules = Array.isArray(rawRules) ? rawRules : rawRules ? [rawRules] : [];
                    const matchedRule = rules.find(
                        (rule) => rule && typeof rule === 'object' && rule.skillId === skill.id
                    );
                    if (!matchedRule) return true;
                    const atLeast = Math.max(1, Number(matchedRule.atLeast) || 1);
                    return newUseCount < atLeast;
                }
            );
        }
        const skillCannotBeCountered = Boolean(skill?.cannotBeCountered);
        const actingCharacter = characters?.[actorUnit?.rosterIndex] || null;
        const actingCharacterId =
            (typeof actingCharacter?.id === 'string' && actingCharacter.id) ||
            (typeof actingCharacter?.characterId === 'string' && actingCharacter.characterId) ||
            null;
        const castStartStatuses = (Array.isArray(actorState.statuses) ? actorState.statuses : [])
            .filter((status) => (status?.remainingTurns || 0) > 0)
            .map((status) => ({
                id: status?.id,
                remainingTurns: status?.remainingTurns,
                metadata: status?.metadata && typeof status.metadata === 'object' ? { ...status.metadata } : {},
            }));
        const nextAttackStatuses = (skill.effects || []).some((effect) =>
            effect?.type === 'damage' || effect?.type === 'health_steal_damage')
            ? castStartStatuses.filter((status) => Number(status.metadata?.nextAttackDamageBonusFlat) > 0)
            : [];
        const nextAttackBonus = nextAttackStatuses.reduce((sum, status) =>
            sum + Math.max(0, Number(status.metadata.nextAttackDamageBonusFlat) || 0), 0);
        const castStartStatusIds = new Set(
            castStartStatuses.filter((status) => status?.id).map((status) => status.id)
        );
        const selection = normalizeTargetSelection(queued.targetSelection);
        const bypassEnemyInvulnerability =
            canActorIgnoreEnemyInvulnerability(actorUnit, skill?.id || null) ||
            doesSkillIgnoreInvulnerability(skill, actorUnit);
        const opponentEntry = (match.players || []).find((p) => p.username !== actingUsername);
        const opponentUsername = opponentEntry?.username;
        const actorAllies = (match.board?.[actingUsername] || [])
            .map((unit, slot) => ({ username: actingUsername, slot, unit }))
            .filter((entry) => entry.unit && entry.unit.alive !== false && !isUnitBanished(entry.unit))
            .filter((entry) => !isUnitSealedFromSkill(entry.unit, skill?.id || null, actorUnit));
        const areaGuardSlots = String(skill?.target || '').trim().toLowerCase() === 'all-enemy'
            ? getAreaSkillGuardSlots(match.board?.[opponentUsername] || []) : null;
        const opponentUnits = (match.board?.[opponentUsername] || [])
            .map((unit, slot) => ({ username: opponentUsername, slot, unit }))
            .filter((entry) => {
                if (!entry.unit || entry.unit.alive === false || isUnitBanished(entry.unit)) return false;
                if (
                    !canActorTargetUnit({
                        actorState,
                        targetUsername: entry.username,
                        targetSlot: entry.slot,
                    })
                ) {
                    return false;
                }
                if (!doesUnitSatisfySkillTargetCondition(
                    entry.unit, skill, actingUsername, actorSlot, actorState
                )) return false;
                if (isUnitSealedFromSkill(entry.unit, skill?.id || null, actorUnit)) return false;
                return (
                    bypassEnemyInvulnerability ||
                    canActorIgnoreTargetInvulnerabilityBySourceMark({
                        actorCharacterId: actingCharacterId,
                        actorSkillId: skill?.id || null,
                        targetUnit: entry.unit,
                    }) ||
                    !isUnitInvulnerableForSkill(entry.unit, skill.classes || [])
                );
            })
            .filter((entry) => !areaGuardSlots || areaGuardSlots.has(entry.slot));
        const allAliveUnits = [...actorAllies, ...opponentUnits];
        const actorHasHarmfulBlind = hasStatusMetadataFlag(actorState, 'harmfulBlind');
        const actorHasHelpfulBlind = hasStatusMetadataFlag(actorState, 'helpfulBlind');
        const allSkillsBlind = hasStatusMetadataFlag(actorState, 'allSkillsBlindToRandomEnemy');
        const confusedTarget = allSkillsBlind ? pickRandomEntry(opponentUnits) : null;
        const shouldRetargetToRandomEnemy = actorHasHarmfulBlind && skillHasHarmfulEffects(skill);
        const shouldRetargetToRandomAlly = actorHasHelpfulBlind && !skillHasHarmfulEffects(skill);
        const selectedTargets = allSkillsBlind && confusedTarget ? [confusedTarget] : selection
            .map((target) => {
                let entry = {
                    username: target.username,
                    slot: target.slot,
                    unit: match.board?.[target.username]?.[target.slot] || null,
                };
                if (!entry.unit || entry.unit.alive === false || isUnitBanished(entry.unit)) return null;

                const targetState = ensureUnitStateShape(entry.unit);
                if (hasStatusMetadataFlag(targetState, 'fullBlind')) {
                    const blindPick = pickRandomEntry(allAliveUnits);
                    if (blindPick?.unit && blindPick.unit.alive !== false) {
                        entry = blindPick;
                    }
                }

                if (shouldRetargetToRandomEnemy) {
                    const harmfulPick = pickRandomEntry(opponentUnits);
                    if (harmfulPick?.unit && harmfulPick.unit.alive !== false) {
                        entry = harmfulPick;
                    }
                } else if (shouldRetargetToRandomAlly) {
                    const helpfulPool = actorAllies.filter((ally) => ally?.unit && ally.unit.alive !== false);
                    const helpfulPick = pickRandomEntry(helpfulPool);
                    if (helpfulPick?.unit && helpfulPick.unit.alive !== false) {
                        entry = helpfulPick;
                    }
                }

                return entry;
            })
            .filter((entry) => {
                if (!entry?.unit || entry.unit.alive === false) return false;
                if (isUnitSealedFromSkill(entry.unit, skill?.id || null, actorUnit)) return false;
                const isEnemyTarget = entry.username !== actingUsername;
                if (!isEnemyTarget) return true;
                if (
                    !canActorTargetUnit({
                        actorState,
                        targetUsername: entry.username,
                        targetSlot: entry.slot,
                    })
                ) {
                    return false;
                }
                if (!doesUnitSatisfySkillTargetCondition(
                    entry.unit, skill, actingUsername, actorSlot, actorState
                )) return false;
                if (isUnitSealedFromSkill(entry.unit, skill?.id || null, actorUnit)) return false;
                return (
                    bypassEnemyInvulnerability ||
                    canActorIgnoreTargetInvulnerabilityBySourceMark({
                        actorCharacterId: actingCharacterId,
                        actorSkillId: skill?.id || null,
                        targetUnit: entry.unit,
                    }) ||
                    !isUnitInvulnerableForSkill(entry.unit, skill.classes || [])
                );
            });
        const skillIsHarmful = skillHasHarmfulEffects(skill);
        const selectedDamageTarget = selectedTargets[0] || null;
        const activeDamageEffects = effects.filter((effect) => {
            if (effect?.type !== 'damage' && effect?.type !== 'health_steal_damage') return false;
            if (!effect.condition) return true;
            return doesEffectConditionMatch({
                condition: effect.condition, actorState,
                targetState: selectedDamageTarget?.unit
                    ? ensureUnitStateShape(selectedDamageTarget.unit) : actorState,
                actorUnit, targetUnit: selectedDamageTarget?.unit || actorUnit,
                actorUsername: actingUsername,
                targetUsername: selectedDamageTarget?.username || actingUsername,
            }) || isConditionalDamageOverrideOnly(effect.condition);
        });
        const isSingleTargetDamageSkill =
            ['single-enemy', 'single-character', 'single-target'].includes(
                String(skill.target || '').trim().toLowerCase()
            ) && activeDamageEffects.length > 0 &&
            activeDamageEffects.every((effect) => ![
                'all-enemy', 'other-enemies', 'all-allies', 'all-units', 'random-enemy',
                'two-random-enemies',
            ].includes(effect.scope)) &&
            activeDamageEffects.some((effect) => (effect.scope || 'target') === 'target');
        const missionAssignmentStatuses = isSingleTargetDamageSkill
            ? castStartStatuses.filter((status) =>
                (Number(status?.metadata?.nextSingleTargetNonAfflictionDamageBonusFlat) || 0) > 0)
            : [];
        const missionAssignmentBonus = missionAssignmentStatuses.reduce((sum, status) =>
            sum + Math.max(0, Number(status.metadata.nextSingleTargetNonAfflictionDamageBonusFlat) || 0), 0);
        let missionAssignmentBonusApplied = false;
        const previousSkillTargetKey = actorState?.snapshots?.currentSkillTargetKey || '';
        const primaryEnemyTarget = selectedTargets.find(
            (entry) =>
                entry?.username &&
                Number.isInteger(entry?.slot) &&
                entry.username !== actingUsername
        );
        actorState.snapshots = actorState.snapshots || {};
        actorState.snapshots.previousSkillTargetKey = previousSkillTargetKey;
        actorState.snapshots.currentSkillTargetKey = primaryEnemyTarget
            ? `${primaryEnemyTarget.username}:${primaryEnemyTarget.slot}`
            : '';
        const previousTargetMarkerStatuses = (Array.isArray(actorState.statuses) ? actorState.statuses : []).filter(
            (status) =>
                status &&
                (Number(status.remainingTurns) || 0) > 0 &&
                typeof status?.metadata?.samePreviousTargetMarkerStatusId === 'string' &&
                status.metadata.samePreviousTargetMarkerStatusId
        );
        previousTargetMarkerStatuses.forEach((status) => {
            const markerStatusId = status.metadata.samePreviousTargetMarkerStatusId;
            Object.values(match.board || {}).forEach((units) => {
                if (!Array.isArray(units)) return;
                units.forEach((unit) => {
                    if (!unit) return;
                    const state = ensureUnitStateShape(unit);
                    state.statuses = (Array.isArray(state.statuses) ? state.statuses : []).filter(
                        (entry) =>
                            !(
                                entry?.id === markerStatusId &&
                                entry?.sourceUsername === actingUsername &&
                                Number(entry?.sourceSlot) === actorSlot
                            )
                    );
                });
            });
            if (!primaryEnemyTarget?.unit) return;
            const markerTooltip =
                typeof status.metadata.samePreviousTargetMarkerTooltipText === 'string' &&
                status.metadata.samePreviousTargetMarkerTooltipText
                    ? status.metadata.samePreviousTargetMarkerTooltipText
                    : 'Sasuke will deal additional damage to this character if he targets them again.';
            applyStatus({
                targetState: ensureUnitStateShape(primaryEnemyTarget.unit),
                statusId: markerStatusId,
                duration: 99,
                sourceSkillId: status.sourceSkillId || skill?.id || null,
                sourceUsername: actingUsername,
                sourceSlot: actorSlot,
                metadata: {
                    harmful: true,
                    tooltipText: markerTooltip,
                },
            });
        });
        const personalReflectStatus = (Array.isArray(actorState.statuses) ? actorState.statuses : []).find(
            (status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return false;
                if (!Boolean(status?.metadata?.reflectNextIncomingSkill)) return false;
                return skillMatchesReflectRule({
                    statusMetadata: status?.metadata || {},
                    skillClasses: skill.classes || [],
                    skillIsHarmful,
                });
            }
        );
        const canReflectByPersonalStatus = Boolean(personalReflectStatus);
        const enemyTargetUsernames = new Set(
            selectedTargets
                .filter((entry) => entry?.username && entry.username !== actingUsername)
                .map((entry) => entry.username)
        );
        let mentalGuardReflectHolder = null;
        if (skillIsHarmful && enemyTargetUsernames.size > 0) {
            for (const username of enemyTargetUsernames) {
                const team = Array.isArray(match.board?.[username]) ? match.board[username] : [];
                for (let slot = 0; slot < team.length; slot += 1) {
                    const unit = team[slot];
                    if (!unit || unit.alive === false) continue;
                    const state = ensureUnitStateShape(unit);
                    const reflectStatus = (Array.isArray(state.statuses) ? state.statuses : []).find((status) => {
                        const remaining = Number(status?.remainingTurns) || 0;
                        if (remaining <= 0) return false;
                        if (!Boolean(status?.metadata?.teamReflectNextIncomingSkill)) return false;
                        return skillMatchesReflectRule({
                            statusMetadata: status?.metadata || {},
                            skillClasses: skill.classes || [],
                            skillIsHarmful,
                        });
                    });
                    if (!reflectStatus) continue;
                    mentalGuardReflectHolder = {
                        username,
                        slot,
                        unit,
                        state,
                        reflectStatusId: reflectStatus.id,
                        reflectStatusMetadata: reflectStatus.metadata || {},
                    };
                    break;
                }
                if (mentalGuardReflectHolder) break;
            }
        }
        const skillCannotBeReflected = Boolean(skill?.cannotBeReflected);
        const shouldReflectTargetsByPersonalStatus = !skillCannotBeReflected && canReflectByPersonalStatus;
        const shouldReflectTargetsByMentalGuard = !skillCannotBeReflected && Boolean(mentalGuardReflectHolder);
        const targetReflectStatusByKey = new Map();
        const getTargetReflectStatus = (recipient) => {
            if (!recipient?.unit || recipient.unit.alive === false) return null;
            if (recipient.username === actingUsername) return null;
            const key = `${recipient.username}:${recipient.slot}`;
            if (targetReflectStatusByKey.has(key)) {
                return targetReflectStatusByKey.get(key);
            }
            const state = ensureUnitStateShape(recipient.unit);
            const reflectStatus = (Array.isArray(state.statuses) ? state.statuses : []).find((status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return false;
                if (!Boolean(status?.metadata?.reflectNextIncomingSkill)) return false;
                return skillMatchesReflectRule({
                    statusMetadata: status?.metadata || {},
                    skillClasses: skill.classes || [],
                    skillIsHarmful,
                });
            });
            targetReflectStatusByKey.set(key, reflectStatus || null);
            return reflectStatus || null;
        };
        if (
            shouldReflectTargetsByPersonalStatus &&
            personalReflectStatus?.id &&
            !Boolean(personalReflectStatus?.metadata?.persistReflectAcrossTriggers)
        ) {
            consumeStatus(actorState, personalReflectStatus.id);
        }
        if (
            shouldReflectTargetsByMentalGuard &&
            mentalGuardReflectHolder?.state &&
            mentalGuardReflectHolder?.reflectStatusId &&
            !Boolean(mentalGuardReflectHolder?.reflectStatusMetadata?.persistReflectAcrossTriggers)
        ) {
            consumeStatus(mentalGuardReflectHolder.state, mentalGuardReflectHolder.reflectStatusId);
        }
        const randomScopeGroupPicks = new Map();
        const reflectedRecipientByOriginalKey = new Map();
        const reflectChakraGrantedKeys = new Set();
        // A reflect status may grant its owner chakra once for each skill it reflects.
        const grantReflectChakra = (owner, reflectStatus) => {
            if (!owner?.username || owner.username === actingUsername) return;
            const key = `${owner.username}:${owner.slot}:${reflectStatus?.id}`;
            if (reflectChakraGrantedKeys.has(key)) return;
            reflectChakraGrantedKeys.add(key);
            // Character Rules: "a reflect of this team succeeded", once per reflected skill.
            fireSuccessEvent(match, 'reflectSucceeds', {
                actorUsername: owner.username, actorSlot: owner.slot,
                attackerUsername: actingUsername, attackerSlot: actorSlot,
                skillId: skill?.id || null, classes: skill?.classes || [],
            });
            const gain = reflectStatus?.metadata?.onReflectGainChakra;
            const amount = Math.max(0, Number(gain?.amount) || 0);
            if (!amount) return;
            const chakraType = String(gain.chakraType || 'random').trim().toLowerCase();
            for (let i = 0; i < amount; i += 1) {
                applyChakraGainToMatch({
                    match, username: owner.username, amount: 1,
                    chakraType: chakraType === 'random' ? pickRandomEntry(chakraTypes) : chakraType,
                });
            }
        };
        const resolveFixedReflectTarget = (metadata, sourceStatus = null) => {
            let fixedUsername = null;
            let fixedSlot = null;
            if (Boolean(metadata?.reflectToFixedTarget)) {
                fixedUsername = metadata?.reflectTargetUsername;
                fixedSlot = Number(metadata?.reflectTargetSlot);
            } else if (Boolean(metadata?.reflectToSourceCaster)) {
                fixedUsername = sourceStatus?.sourceUsername;
                fixedSlot = Number(sourceStatus?.sourceSlot);
            } else {
                return null;
            }
            if (typeof fixedUsername !== 'string' || !fixedUsername || !Number.isInteger(fixedSlot)) return null;
            const fixedUnit = match?.board?.[fixedUsername]?.[fixedSlot] || null;
            if (!fixedUnit || fixedUnit.alive === false) return null;
            return { username: fixedUsername, slot: fixedSlot, unit: fixedUnit };
        };
        const reflectRecipients = (recipients = []) =>
            (Array.isArray(recipients) ? recipients : []).map((recipient) => {
                if (!recipient?.unit || recipient.unit.alive === false) return recipient;
                if (recipient.username === actingUsername) return recipient;
                if (skillCannotBeReflected) return recipient;
                const targetReflectStatus = getTargetReflectStatus(recipient);
                if (targetReflectStatus?.id) {
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const metadata = targetReflectStatus?.metadata || {};
                    grantReflectChakra(recipient, targetReflectStatus);
                    if (!Boolean(metadata?.persistReflectAcrossTriggers)) {
                        consumeStatus(targetState, targetReflectStatus.id);
                    }
                    const fixedTarget = resolveFixedReflectTarget(metadata, targetReflectStatus);
                    if (fixedTarget) {
                        return fixedTarget;
                    }
                    if (Boolean(metadata?.reflectBackToCaster)) {
                        return { username: actingUsername, slot: actorSlot, unit: actorUnit };
                    }
                    const reflectToRandomCasterAlly =
                        Boolean(metadata?.reflectToRandomCasterAlly) ||
                        Boolean(metadata?.reflectToRandomEnemyTarget);
                    if (!reflectToRandomCasterAlly) {
                        return { username: actingUsername, slot: actorSlot, unit: actorUnit };
                    }
                    const alternatives = actorAllies.filter(
                        (entry) =>
                            entry?.unit &&
                            entry.unit.alive !== false &&
                            Number(entry.slot) !== Number(actorSlot)
                    );
                    if (alternatives.length > 0) {
                        return alternatives[Math.floor(Math.random() * alternatives.length)];
                    }
                    return { username: actingUsername, slot: actorSlot, unit: actorUnit };
                }
                if (shouldReflectTargetsByMentalGuard) {
                    return { username: actingUsername, slot: actorSlot, unit: actorUnit };
                }
                if (!shouldReflectTargetsByPersonalStatus) return recipient;
                const personalReflectMetadata = personalReflectStatus?.metadata || {};
                const fixedPersonalTarget = resolveFixedReflectTarget(personalReflectMetadata, personalReflectStatus);
                if (fixedPersonalTarget) {
                    return fixedPersonalTarget;
                }
                if (Boolean(personalReflectMetadata?.reflectBackToCaster)) {
                    return { username: actingUsername, slot: actorSlot, unit: actorUnit };
                }
                const reflectToRandomCasterAlly =
                    Boolean(personalReflectMetadata?.reflectToRandomCasterAlly) ||
                    Boolean(personalReflectMetadata?.reflectToRandomEnemyTarget);
                if (!reflectToRandomCasterAlly) {
                    return recipient;
                }
                const originalKey = `${recipient.username}:${recipient.slot}`;
                const existingRedirect = reflectedRecipientByOriginalKey.get(originalKey);
                if (existingRedirect?.unit && existingRedirect.unit.alive !== false) {
                    return existingRedirect;
                }
                const alternatives = actorAllies.filter(
                    (entry) =>
                        entry?.unit &&
                        entry.unit.alive !== false &&
                        Number(entry.slot) !== Number(actorSlot)
                );
                if (alternatives.length > 0) {
                    const redirect = alternatives[Math.floor(Math.random() * alternatives.length)];
                    reflectedRecipientByOriginalKey.set(originalKey, redirect);
                    return redirect;
                }
                const fallback = { username: actingUsername, slot: actorSlot, unit: actorUnit };
                reflectedRecipientByOriginalKey.set(originalKey, fallback);
                return fallback;
            });
        const resolveRecipients = (effect) => {
            const scope = effect?.scope;
            if (allSkillsBlind && confusedTarget && scope !== 'controlled-source') {
                return filterHelpfulImmuneRecipients({
                    effect, recipients: reflectRecipients([confusedTarget]), actingUsername,
                });
            }
            if (scope === 'controlled-source') {
                const controlledStatusId = effect?.metadata?.controlledStatusId;
                const units = Array.isArray(match.board?.[opponentUsername])
                    ? match.board[opponentUsername] : [];
                return units.flatMap((unit, slot) =>
                    unit?.alive !== false && ensureUnitStateShape(unit).statuses.some((status) =>
                        status?.id === controlledStatusId && (Number(status.remainingTurns) || 0) > 0 &&
                        status.sourceUsername === actingUsername && status.sourceSlot === actorSlot)
                        ? [{ username: opponentUsername, slot, unit }] : []);
            }
            if (scope === 'linked-enemy-other-than-target') {
                const linkedStatusId = effect?.metadata?.linkedTargetStatusId;
                const selectedKeys = new Set(selectedTargets.map((entry) => `${entry.username}:${entry.slot}`));
                return reflectRecipients(opponentUnits.filter((entry) =>
                    !selectedKeys.has(`${entry.username}:${entry.slot}`) &&
                    (entry.unit.state?.statuses || []).some((status) =>
                        status?.id === linkedStatusId && (Number(status.remainingTurns) || 0) > 0 &&
                        status.sourceUsername === actingUsername && status.sourceSlot === actorSlot
                    )
                ));
            }
            if (scope === 'all-enemy-without-source-status') {
                const excludedStatusId = effect?.metadata?.excludedStatusId;
                return reflectRecipients(opponentUnits.filter((entry) =>
                    !(entry.unit.state?.statuses || []).some((status) =>
                        status?.id === excludedStatusId && (Number(status.remainingTurns) || 0) > 0 &&
                        status.sourceUsername === actingUsername && status.sourceSlot === actorSlot
                    )
                ));
            }
            if (scope === 'self') {
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: [{ username: actingUsername, slot: actorSlot, unit: actorUnit }],
                    actingUsername,
                });
            }
            if (scope === 'all-units') {
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: [...actorAllies, ...opponentUnits],
                    actingUsername,
                });
            }
            if (scope === 'all-allies') {
                return filterHelpfulImmuneRecipients({ effect, recipients: actorAllies, actingUsername });
            }
            // The user's allies, leaving the user out.
            if (scope === 'all-other-allies') {
                return filterHelpfulImmuneRecipients({
                    effect, recipients: actorAllies.filter((entry) => entry.slot !== actorSlot), actingUsername,
                });
            }
            if (scope === 'target') {
                // Units carrying the caster's mark (Minato's Flying Thunder God) are targeted too.
                const markStatusId = effect?.metadata?.alsoTargetMarkedStatusId;
                const selectedKeys = new Set(selectedTargets.map((entry) => `${entry.username}:${entry.slot}`));
                const markedTargets = markStatusId
                    ? [...actorAllies, ...opponentUnits].filter((entry) =>
                        !(entry.username === actingUsername && entry.slot === actorSlot) &&
                        !selectedKeys.has(`${entry.username}:${entry.slot}`) &&
                        (entry.unit.state?.statuses || []).some((status) =>
                            status?.id === markStatusId && (Number(status.remainingTurns) || 0) > 0 &&
                            status.sourceUsername === actingUsername && status.sourceSlot === actorSlot))
                    : [];
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: reflectRecipients([...selectedTargets, ...markedTargets]),
                    actingUsername,
                });
            }
            if (scope === 'all-enemy') {
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: reflectRecipients(opponentUnits),
                    actingUsername,
                });
            }
            if (scope === 'all-other-enemy') {
                const selectedKeys = new Set(
                    selectedTargets
                        .filter((entry) => entry?.username && Number.isInteger(entry?.slot))
                        .map((entry) => `${entry.username}:${entry.slot}`)
                );
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: reflectRecipients(
                        opponentUnits.filter((entry) => !selectedKeys.has(`${entry.username}:${entry.slot}`))
                    ),
                    actingUsername,
                });
            }
            if (scope === 'random-enemy') {
                if (!opponentUnits.length) return [];
                const randomGroupKey = effect?.metadata?.randomScopeGroupKey;
                if (randomGroupKey) {
                    const savedPick = randomScopeGroupPicks.get(randomGroupKey);
                    if (savedPick?.unit && savedPick.unit.alive !== false) {
                        return filterHelpfulImmuneRecipients({
                            effect,
                            recipients: reflectRecipients([savedPick]),
                            actingUsername,
                        });
                    }
                    const groupedPick = opponentUnits[Math.floor(Math.random() * opponentUnits.length)];
                    if (groupedPick) {
                        randomScopeGroupPicks.set(randomGroupKey, groupedPick);
                        return filterHelpfulImmuneRecipients({
                            effect,
                            recipients: reflectRecipients([groupedPick]),
                            actingUsername,
                        });
                    }
                    return [];
                }
                const pick = opponentUnits[Math.floor(Math.random() * opponentUnits.length)];
                return pick
                    ? filterHelpfulImmuneRecipients({
                          effect,
                          recipients: reflectRecipients([pick]),
                          actingUsername,
                      })
                    : [];
            }
            if (scope === 'two-random-enemies') {
                if (!opponentUnits.length) return [];
                const pool = [...opponentUnits];
                const picks = [];
                for (let i = 0; i < 2; i += 1) {
                    const index = Math.floor(Math.random() * pool.length);
                    picks.push(pool[index]);
                    if (pool.length > 1) pool.splice(index, 1);
                }
                return filterHelpfulImmuneRecipients({
                    effect, recipients: reflectRecipients(picks), actingUsername,
                });
            }
            if (scope === 'random-other-enemy') {
                const selectedKeys = new Set(
                    selectedTargets
                        .filter((entry) => entry?.username && Number.isInteger(entry?.slot))
                        .map((entry) => `${entry.username}:${entry.slot}`)
                );
                const pool = opponentUnits.filter(
                    (entry) => !selectedKeys.has(`${entry.username}:${entry.slot}`)
                );
                if (!pool.length) return [];
                const randomGroupKey = effect?.metadata?.randomScopeGroupKey;
                if (randomGroupKey) {
                    const savedPick = randomScopeGroupPicks.get(randomGroupKey);
                    if (
                        savedPick?.unit &&
                        savedPick.unit.alive !== false &&
                        !selectedKeys.has(`${savedPick.username}:${savedPick.slot}`)
                    ) {
                        return filterHelpfulImmuneRecipients({
                            effect,
                            recipients: reflectRecipients([savedPick]),
                            actingUsername,
                        });
                    }
                    const groupedPick = pool[Math.floor(Math.random() * pool.length)];
                    if (groupedPick) {
                        randomScopeGroupPicks.set(randomGroupKey, groupedPick);
                        return filterHelpfulImmuneRecipients({
                            effect,
                            recipients: reflectRecipients([groupedPick]),
                            actingUsername,
                        });
                    }
                    return [];
                }
                const pick = pool[Math.floor(Math.random() * pool.length)];
                return pick
                    ? filterHelpfulImmuneRecipients({
                          effect,
                          recipients: reflectRecipients([pick]),
                          actingUsername,
                      })
                    : [];
            }
            if (scope === 'other-enemies') {
                const selectedKeys = new Set(
                    selectedTargets
                        .filter((entry) => entry?.username && Number.isInteger(entry?.slot))
                        .map((entry) => `${entry.username}:${entry.slot}`)
                );
                return filterHelpfulImmuneRecipients({
                    effect,
                    recipients: reflectRecipients(
                        opponentUnits.filter((entry) => !selectedKeys.has(`${entry.username}:${entry.slot}`))
                    ),
                    actingUsername,
                });
            }
            return filterHelpfulImmuneRecipients({
                effect,
                recipients: reflectRecipients(selectedTargets),
                actingUsername,
            });
        };

        const crystalBallSuppressionStatuses = (actorState.statuses || []).filter((status) =>
            (Number(status?.remainingTurns) || 0) > 0 &&
            status?.sourceUsername === opponentUsername &&
            (Number(status?.metadata?.firstHarmfulSkillAgainstSourceTeamNonAfflictionReductionFlat) || 0) > 0
        );
        const harmfulEffectTargetsTeam = (effect, teamUsername) => {
            if (!isHarmfulEffect(effect)) return false;
            const scope = effect?.scope || 'target';
            if (scope === 'self' || scope === 'all-allies') return actingUsername === teamUsername;
            if (scope === 'all-units') return true;
            if (['all-enemy', 'all-other-enemy', 'other-enemies', 'random-enemy',
                'two-random-enemies',
                'random-other-enemy', 'all-enemy-without-source-status',
                'linked-enemy-other-than-target'].includes(scope)) {
                return opponentUsername === teamUsername && opponentUnits.length > 0;
            }
            return selectedTargets.some((target) => target?.username === teamUsername);
        };
        const crystalBallSuppressionToConsume = new Set(
            skillIsHarmful
                ? crystalBallSuppressionStatuses.filter((status) =>
                    effects.some((effect) => harmfulEffectTargetsTeam(effect, status.sourceUsername))
                ).map((status) => status.id)
                : []
        );

        const pendingDamage = new Map();
        const afflictionDamageRecipients = new Map();
        const crystalBallReductionRemainingByRecipient = new Map();
        const deferredStatusRemovals = [];
        const evadedRecipients = new Set();
        const evadeDecisionByRecipient = new Map();
        let skillCancelledByEvade = false;
        const skillCannotBeEvaded =
            skillIsHarmful &&
            effects.length > 0 &&
            effects.every((effect) => !isHarmfulEffect(effect) || Boolean(effect?.metadata?.cannotBeEvaded));
        const didEvadeRecipient = (recipient) =>
            evadedRecipients.has(`${recipient?.username || ''}:${recipient?.slot ?? ''}`);
        const queueDamage = (recipient, amount, effect, damageSource = null) => {
            if (!recipient?.unit || recipient.unit.alive === false) return;
            const numericAmount = Math.max(0, Number(amount) || 0);
            if (numericAmount <= 0) return;
            const baseDamage = Math.max(0, Number(effect?.amount) || 0) +
                (isUnitStunned(ensureUnitStateShape(recipient.unit), recipient.unit)
                    ? Math.max(0, Number(effect?.metadata?.bonusDamageIfTargetStunned) || 0) : 0);
            const ignoreDamageReduction =
                Boolean(effect?.metadata?.ignoreDamageReduction) ||
                hasSkillSpecificStatusFlag(actorState, skill.id || null, 'ignoreDamageReductionForSkillIds');
            const ignoreDestructibleDefense =
                Boolean(effect?.metadata?.ignoreDestructibleDefense) ||
                hasSkillSpecificStatusFlag(actorState, skill.id || null, 'ignoreDestructibleDefenseForSkillIds');
            const effectSkillClasses = withEffectDamageType(Array.isArray(effect?.metadata?.skillClasses)
                ? effect.metadata.skillClasses
                : Array.isArray(skill?.classes) ? skill.classes : [], effect)
                .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                .filter(Boolean);
            if (
                Boolean(effect?.metadata?.afflictionDamage) &&
                !effectSkillClasses.includes('affliction')
            ) {
                effectSkillClasses.push('affliction');
            }
            const key = [
                recipient.username || '',
                Number.isInteger(recipient.slot) ? recipient.slot : '',
                ignoreDamageReduction ? 1 : 0,
                ignoreDestructibleDefense ? 1 : 0,
                effect?.type === 'health_steal_damage' || Boolean(effect?.metadata?.healthStealDamage) ? 1 : 0,
                effectSkillClasses.slice().sort().join(','),
                effect?.metadata?.onSuccessfulDamageApplyStatusToTarget?.statusId || '',
                Number.isFinite(effect?.metadata?.executeBelowHpThreshold)
                    ? Number(effect.metadata.executeBelowHpThreshold) : '',
                damageSource?.username || '',
                Number.isInteger(damageSource?.slot) ? damageSource.slot : '',
            ].join('|');
            const existing = pendingDamage.get(key);
            if (existing) {
                existing.amount += numericAmount;
                existing.sourceBaseDamage += baseDamage;
                return;
            }
            pendingDamage.set(key, {
                recipient,
                amount: numericAmount,
                sourceBaseDamage: baseDamage,
                ignoreDamageReduction,
                ignoreDestructibleDefense,
                afflictionDamage: Boolean(effect?.metadata?.afflictionDamage),
                skillClasses: effectSkillClasses,
                sourceSkillId: skill?.id || null,
                sourceUsername: damageSource?.username || actingUsername,
                sourceSlot: Number.isInteger(damageSource?.slot) ? damageSource.slot : actorSlot,
                damageDebugLabel: damageSource?.unit
                    ? characters?.[damageSource.unit.rosterIndex]?.name || null : null,
                minimumHp: Math.max(0, Number(effect?.metadata?.minimumHp) || 0),
                executeBelowHpThreshold: Number.isFinite(effect?.metadata?.executeBelowHpThreshold)
                    ? Math.max(0, Number(effect.metadata.executeBelowHpThreshold)) +
                        getExecuteThresholdBonusForSource(recipient.unit, actingUsername, actorSlot)
                    : null,
                onSuccessfulDamageApplyStatusToTarget:
                    effect?.metadata?.onSuccessfulDamageApplyStatusToTarget || null,
                healthStealDamage:
                    effect?.type === 'health_steal_damage' ||
                    Boolean(effect?.metadata?.healthStealDamage),
            });
        };
        const shouldEvadeForRecipient = (recipient) => {
            if (!recipient?.unit || recipient.unit.alive === false) return false;
            const isEnemySkill = recipient.username !== actingUsername;
            if (!isEnemySkill) return false;
            if (hasStatusMetadataFlag(actorState, 'cannotBeEvadedSkills')) {
                return false;
            }
            const recipientKey = `${recipient.username}:${recipient.slot}`;
            if (evadeDecisionByRecipient.has(recipientKey)) {
                return Boolean(evadeDecisionByRecipient.get(recipientKey));
            }
            const targetState = ensureUnitStateShape(recipient.unit);
            if (targetState._lastEvadeTurnMarker === turnMarker) {
                evadeDecisionByRecipient.set(recipientKey, false);
                return false;
            }
            const evadeDisabledBySource = Array.isArray(targetState?.statuses)
                ? targetState.statuses.some((status) => {
                      const remaining = Number(status?.remainingTurns) || 0;
                      if (remaining <= 0) return false;
                      return (
                          status?.metadata?.cannotEvadeFromSourceCharacterId &&
                          status.metadata.cannotEvadeFromSourceCharacterId === actingCharacterId
                      );
                  })
                : false;
            if (evadeDisabledBySource) {
                evadeDecisionByRecipient.set(recipientKey, false);
                return false;
            }
            const evadeChance = getEvadeChanceAgainstSkill({
                targetState,
                skillClasses: skill.classes || [],
                isEnemySkill,
            });
            if (!rollPercentSuccess(evadeChance)) {
                evadeDecisionByRecipient.set(recipientKey, false);
                return false;
            }
            evadeDecisionByRecipient.set(recipientKey, true);
            evadedRecipients.add(`${recipient.username}:${recipient.slot}`);
            targetState._lastEvadeTurnMarker = turnMarker;
            applyOnEvadeBonuses({
                targetState,
                sourceUsername: actingUsername,
                sourceSlot: actorSlot,
                sourceSkillId: skill.id || null,
                skillClasses: skill.classes || [],
            });
            applyStatus({
                targetState: actorState,
                statusId: 'skill_evaded_notification',
                duration: 1,
                sourceSkillId: skill.id || null,
                sourceUsername: actingUsername,
                sourceSlot: actorSlot,
                metadata: {
                    tooltipText: 'This character had a skill evaded.',
                },
                fresh: true,
            });
            applyOnSkillEvadedBonuses({
                actorState: targetState,
                ownerUsername: recipient.username,
                ownerSlot: recipient.slot,
                sourceUsername: actingUsername,
                sourceSlot: actorSlot,
                sourceSkillId: skill.id || null,
            });
            return true;
        };
        const shouldCancelByEvade = (recipient) => {
            if (!recipient?.unit || recipient.unit.alive === false) return false;
            if (recipient.username === actingUsername) return false;
            if (!skillIsHarmful) return false;
            if (skillCannotBeEvaded) return false;
            return didEvadeRecipient(recipient) || shouldEvadeForRecipient(recipient);
        };
        const damagingPassiveRecipients = new Set();
        const targetedTriggerGroupsThisCast = new Set();
        const preflightRecipientsByTargetType = (() => {
            const targetType = String(skill?.target || '').trim().toLowerCase();
            if (targetType === 'single-enemy' || targetType === 'single-character') {
                return reflectRecipients(selectedTargets.filter((entry) => entry?.username !== actingUsername));
            }
            if (targetType === 'all-enemy' || targetType === 'other-enemies') {
                return reflectRecipients(opponentUnits);
            }
            return [];
        })();
        if (
            !skillCannotBeCountered &&
            maybeTriggerReactiveDefenses({
                match,
                turnMarker,
                actingUsername,
                recipient: { username: actingUsername, slot: actorSlot, unit: actorUnit },
                actorUnit,
                skillClasses: skill.classes || [],
                skillIsHarmful,
                sourceSkillId: skill.id || null,
                allowSelfTrapTrigger: true,
                skill,
                characters,
                skillTargetUnits: (() => {
                    const targetType = String(skill?.target || '').trim().toLowerCase();
                    if (['all-enemy', 'other-enemies', 'self-and-all-enemies', 'all-characters'].includes(targetType)) {
                        return opponentUnits.map((entry) => entry.unit);
                    }
                    return selectedTargets.map((entry) => entry?.unit).filter(Boolean);
                })(),
            })
        ) {
            skillCancelledByEvade = true;
            pendingDamage.clear();
        }
        const damagingEffects = effects.some((effect) =>
                effect?.type === 'damage' || effect?.type === 'health_steal_damage' ||
                Math.max(0, Number(effect?.metadata?.turnEndDamage) || 0) > 0
            );
        if (!damagingEffects) {
                (match.board?.[opponentUsername] || []).forEach((opponentUnit, opponentSlot) => {
                    if (!opponentUnit || opponentUnit.alive === false) return;
                    const passive = (opponentUnit.state?.statuses || []).find((status) =>
                        status?.metadata?.passive === true &&
                        (Number(status?.metadata?.bonusAgainstNonDamagingSkillUser) || 0) > 0 &&
                        (Number(status.remainingTurns) || 0) > 0
                    );
                    if (!passive || characters?.[opponentUnit.rosterIndex]?.characterId !== 'mizuki') return;
                    applyStatus({
                        targetState: actorState, statusId: 'mizuki_meld_in_the_shadows_mark', duration: 1,
                        sourceSkillId: null, sourceUsername: opponentUsername, sourceSlot: opponentSlot,
                        metadata: { harmful: true, turnDurationAnchor: 'source_turn',
                            bonusDamageFromSourceSkillsFlat: Number(passive.metadata.bonusAgainstNonDamagingSkillUser),
                            bonusDamageFromSourceCharacterId: 'mizuki',
                            bonusDamageAppliesToSkillIds: [
                                'mizuki-kunai-ambush', 'mizuki-execution-shuriken',
                                'mizuki-execution-shuriken-windmill',
                            ],
                            tooltipText: 'Mizuki deals 5 additional damage to this character until his turn ends.' },
                        fresh: false,
                    });
                });
        }
        for (const recipient of preflightRecipientsByTargetType) {
            if (!recipient?.unit || recipient.unit.alive === false) continue;
            const targetState = ensureUnitStateShape(recipient.unit);
            if (
                doesTargetIgnoreSkillByClass({
                    targetState,
                    skillClasses: skill.classes || [],
                    isEnemySkill: recipient.username !== actingUsername,
                })
            ) {
                continue;
            }
            triggerOnEnemySkillTargetedBonuses({
                match,
                actingUsername,
                actorUnit,
                actorSlot,
                recipient,
                skill,
                triggeredGroupsThisCast: targetedTriggerGroupsThisCast,
            });
            if (
                skillIsHarmful &&
                !skillCannotBeCountered &&
                maybeTriggerReactiveDefenses({
                    match,
                    turnMarker,
                    actingUsername,
                    recipient,
                    actorUnit,
                    skillClasses: skill.classes || [],
                    skillIsHarmful: skillHasHarmfulEffects(skill),
                    sourceSkillId: skill.id || null,
                    skill,
                    characters,
                })
            ) {
                skillCancelledByEvade = true;
                pendingDamage.clear();
                break;
            }
            if (!shouldCancelByEvade(recipient)) continue;
            continue;
        }

        const actorSilencedToNonDamage = hasStatusMetadataFlag(actorState, 'silenceNonDamageEffects');
        const chosenSkillClass = resolveSkillClassChoiceForCast({ skill, queued });
        effects.forEach((rawEffect) => {
            let effect = materializeEffectWithSkillClassChoice(rawEffect, chosenSkillClass);
            if (skillCancelledByEvade) return;
            const effectType = effect?.type;
            if (actorSilencedToNonDamage && effectType !== 'damage') return;
            const rollPerRecipient = Boolean(effect?.rollPerRecipient);
            const chance = Number(effect?.chance);
            if (!rollPerRecipient && Number.isFinite(chance) && chance >= 0 && chance < 100) {
                if (!rollPercentSuccess(chance)) return;
            }
            const activationChance = Number(effect?.activationChancePercent);
            if (!rollPerRecipient && Number.isFinite(activationChance) && !rollPercentSuccess(activationChance)) {
                return;
            }
            const selectedTargetRelation = effect?.condition?.selectedTargetRelation;
            if (selectedTargetRelation) {
                const selectedTarget = selectedTargets[0];
                const isSelf = selectedTarget?.username === actingUsername &&
                    selectedTarget?.slot === actorSlot;
                const isEnemy = Boolean(selectedTarget?.username) &&
                    selectedTarget.username !== actingUsername;
                if ((selectedTargetRelation === 'self' && !isSelf) ||
                    (selectedTargetRelation === 'enemy' && !isEnemy)) return;
            }
            const selectedTargetStatusId = effect?.condition?.selectedTargetStatusId;
            if (selectedTargetStatusId) {
                const selectedTarget = selectedTargets[0];
                const selectedStatuses = selectedTarget?.unit
                    ? ensureUnitStateShape(selectedTarget.unit).statuses : [];
                if (!selectedStatuses.some((status) =>
                    status?.id === selectedTargetStatusId &&
                    (Number(status?.remainingTurns) || 0) > 0 &&
                    (!effect.condition.selectedTargetStatusFromActor ||
                        (status.sourceUsername === actingUsername && status.sourceSlot === actorSlot))
                )) return;
            }
            const selectedTargetMissingStatusId = effect?.condition?.selectedTargetMissingStatusId;
            if (selectedTargetMissingStatusId) {
                const selectedTarget = selectedTargets[0];
                const selectedStatuses = selectedTarget?.unit
                    ? ensureUnitStateShape(selectedTarget.unit).statuses : [];
                if (selectedStatuses.some((status) => status?.id === selectedTargetMissingStatusId &&
                    (Number(status?.remainingTurns) || 0) > 0)) return;
            }
            if (effectType === 'damage' || effectType === 'health_steal_damage') {
                const isHealthStealDamage = effectType === 'health_steal_damage';
                const delegatedStatusId = effect?.metadata?.damageSourceControlledStatusId;
                const controlledSource = delegatedStatusId
                    ? resolveRecipients({ scope: 'controlled-source',
                        metadata: { controlledStatusId: delegatedStatusId } })[0]
                    : null;
                if (delegatedStatusId && !controlledSource) return;
                const recipients = resolveRecipients(effect);
                if (Boolean(effect?.metadata?.splitAmountEvenlyAmongRecipients)) {
                    // The base amount is shared evenly by every hit (a reflected share still counts);
                    // bonuses then apply per hit.
                    const hitCount = recipients
                        .filter((recipient) => recipient?.unit && recipient.unit.alive !== false).length;
                    if (hitCount <= 0) return;
                    effect = {
                        ...effect,
                        amount: Math.floor(Math.max(0, Number(effect.amount) || 0) / hitCount),
                    };
                }
                recipients.forEach((recipient) => {
                    if (skillCancelledByEvade) return;
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    if (controlledSource &&
                        (recipient.username !== controlledSource.username ||
                            recipient.slot !== controlledSource.slot)) return;
                    if (rollPerRecipient && Number.isFinite(chance) && chance >= 0 && chance < 100) {
                        if (!rollPercentSuccess(chance)) return;
                    }
                    if (rollPerRecipient && Number.isFinite(activationChance)) {
                        if (!rollPercentSuccess(activationChance)) return;
                    }
                    if (recipient.username !== actingUsername) {
                        const passiveRecipientKey = `${recipient.username}:${recipient.slot}`;
                        if (!damagingPassiveRecipients.has(passiveRecipientKey)) {
                            damagingPassiveRecipients.add(passiveRecipientKey);
                            triggerOnEnemySkillTargetedBonuses({
                                match, actingUsername, actorUnit, actorSlot,
                                recipient, skill, damagingEffectOnly: true,
                                triggeredGroupsThisCast: targetedTriggerGroupsThisCast,
                            });
                        }
                    }
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (hasStatusMetadataFlag(targetState, 'invulnerableToHarmfulEffects')) {
                        return;
                    }
                    if (
                        doesEffectTargetHelpfulRecipient({ effect, recipient, actingUsername }) &&
                        !doesEffectIgnoreHelpfulInvulnerability(effect) &&
                        isUnitInvulnerableToHelpfulSkills(recipient.unit)
                    ) {
                        return;
                    }
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (!Boolean(effect?.metadata?.cannotBeEvaded) && shouldCancelByEvade(recipient)) {
                        return;
                    }
                    if (isHarmfulEffect(effect)) {
                        if (skillCannotBeCountered) {
                            // This skill bypasses reactive counter mechanics.
                        } else {
                        const counterCancelled = maybeTriggerReactiveDefenses({
                            match,
                            turnMarker,
                            actingUsername,
                            recipient,
                            actorUnit,
                            skillClasses: skill.classes || [],
                            skillIsHarmful: skillHasHarmfulEffects(skill),
                            sourceSkillId: skill.id || null,
                            skill,
                            characters,
                        });
                        if (counterCancelled) {
                            skillCancelledByEvade = true;
                            pendingDamage.clear();
                            return;
                        }
                        }
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatches = doesEffectConditionMatch({
                            condition,
                            actorState,
                            targetState,
                            actorUnit,
                            actorUsername: actingUsername,
                            targetUnit: recipient.unit,
                            targetUsername: recipient.username,
                        });
                        if (!conditionMatches && !isConditionalDamageOverrideOnly(condition)) return;
                        if (conditionMatches && condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    // exactSelfDamage: damage the user deals to themself is exactly its amount. The
                    // user's own damage bonuses do not raise it, and their damage reduction and
                    // destructible defense do not stop it. Without it, self-damage works as it always has.
                    if (effect?.metadata?.exactSelfDamage && !controlledSource &&
                        recipient.username === actingUsername && recipient.slot === actorSlot) {
                        queueDamage(recipient, Math.max(0, Number(effect.amount) || 0), {
                            ...effect, metadata: { ...effect.metadata, ignoreDamageReduction: true, ignoreDestructibleDefense: true },
                        });
                        return;
                    }
                    const damageActorUnit = controlledSource?.unit || actorUnit;
                    const damageActorState = controlledSource
                        ? ensureUnitStateShape(controlledSource.unit) : actorState;
                    const damageSkillClasses = withEffectDamageType(Array.isArray(effect?.metadata?.skillClasses)
                        ? effect.metadata.skillClasses : skill.classes || [], effect);
                    const amount = resolveEffectDamageAmount({
                        effect,
                        actorState: damageActorState,
                        actorUnit: damageActorUnit,
                        targetState,
                        targetUnit: recipient.unit,
                        skillClasses: damageSkillClasses,
                    });
                    const skillSpecificBonus = controlledSource ? 0 :
                        getSkillSpecificDamageBonus(actorState, skill.id || null) +
                        getInvulnerableTargetDamageBonus(actorState, recipient.unit, damageSkillClasses);
                    const passiveBonus = controlledSource ? 0 : getCharacterPassiveDamageBonus({
                        actorState,
                        actorUsername: actingUsername,
                        actorSlot,
                        targetState,
                        skillClasses: damageSkillClasses,
                    }) + getDeadAllyDamageBonus({
                        match,
                        actorUnit,
                        actorState,
                        actorUsername: actingUsername,
                        skillClasses: damageSkillClasses,
                    });
                    const samePreviousTargetBonus = controlledSource ? 0 : getSamePreviousTargetDamageBonus({
                        actorState,
                        recipient,
                        skillId: skill.id || null,
                    });
                    const targetSourceBonus = getTargetBonusDamageFromSource({
                        targetState,
                        sourceCharacterId: controlledSource
                            ? (characters?.[controlledSource.unit.rosterIndex]?.id || null) : actingCharacterId,
                        sourceSkillId: skill.id || null,
                        sourceUsername: controlledSource?.username || actingUsername,
                        sourceSlot: controlledSource?.slot ?? actorSlot,
                        skillClasses: damageSkillClasses,
                        afflictionDamage: Boolean(effect?.metadata?.afflictionDamage) ||
                            hasSkillClass(damageSkillClasses, 'affliction'),
                    });
                    const afflictionDamage = Boolean(effect?.metadata?.afflictionDamage) ||
                        hasSkillClass(damageSkillClasses, 'affliction');
                    const recipientKey = `${recipient.username}:${recipient.slot}`;
                    if (afflictionDamage && amount > 0 && !controlledSource) {
                        afflictionDamageRecipients.set(recipientKey, recipient);
                    }
                    let additionalDamage = 0;
                    if (!controlledSource && !afflictionDamage) {
                        if (teamDefenseDamageBonus > 0 && hasDestructibleDefense() &&
                            !teamDefenseBonusAppliedTo.has(recipientKey)) {
                            additionalDamage += teamDefenseDamageBonus;
                            teamDefenseBonusAppliedTo.add(recipientKey);
                        }
                        if (missionAssignmentBonus > 0 && !missionAssignmentBonusApplied &&
                            (effect.scope || 'target') === 'target') {
                            additionalDamage += missionAssignmentBonus;
                            missionAssignmentBonusApplied = true;
                        }
                    }
                    const rawAmount = capEffectDamage(effect, Math.max(0,
                        amount + skillSpecificBonus + passiveBonus + samePreviousTargetBonus +
                            targetSourceBonus + (controlledSource ? 0 : nextAttackBonus) + additionalDamage +
                            getTargetStatusDamageBonus(effect, targetState)
                    ));
                    let crystalBallReduction = 0;
                    if (!afflictionDamage && crystalBallSuppressionToConsume.size > 0) {
                        const remaining = crystalBallReductionRemainingByRecipient.has(recipientKey)
                            ? crystalBallReductionRemainingByRecipient.get(recipientKey)
                            : crystalBallSuppressionStatuses.reduce((sum, status) =>
                                sum + (crystalBallSuppressionToConsume.has(status.id) &&
                                    status.sourceUsername === recipient.username
                                    ? Math.max(0, Number(
                                        status.metadata.firstHarmfulSkillAgainstSourceTeamNonAfflictionReductionFlat
                                    ) || 0) : 0), 0);
                        crystalBallReduction = Math.min(rawAmount, remaining);
                        crystalBallReductionRemainingByRecipient.set(recipientKey, remaining - crystalBallReduction);
                    }
                    let towerAdjustment = controlledSource || recipient.username === actingUsername ? 0
                        : getTowerAugmentDamageAdjustment({
                            actorUnit, actorState, targetUnit: recipient.unit, targetState,
                            amount: rawAmount - crystalBallReduction, afflictionDamage, skillClasses: damageSkillClasses,
                        });
                    let towerEffect = effect;
                    if (towerTurn?.adjustDamage && !controlledSource && recipient.username !== actingUsername) {
                        const adjusted = towerTurn.adjustDamage({
                            match, actingUsername, actorSlot, actorUnit, actorState, recipient, targetState, skill, effect,
                            amount: rawAmount - crystalBallReduction + towerAdjustment, afflictionDamage,
                            skillClasses: damageSkillClasses,
                            targetDamageReductionFlat: Math.max(0, Number(getStatusMetadataTotals(targetState, recipient.unit).damageReductionFlat) || 0),
                        }) || {};
                        towerAdjustment += Number(adjusted.extra) || 0;
                        if (adjusted.ignoreDamageReduction || adjusted.ignoreDestructibleDefense) {
                            towerEffect = { ...effect, metadata: { ...(effect?.metadata || {}),
                                ...(adjusted.ignoreDamageReduction ? { ignoreDamageReduction: true } : {}),
                                ...(adjusted.ignoreDestructibleDefense ? { ignoreDestructibleDefense: true } : {}) } };
                        }
                    }
                    const totalAmount = Math.max(0, rawAmount - crystalBallReduction + towerAdjustment);
                    queueDamage(recipient, totalAmount, towerEffect, controlledSource);
                });
                return;
            }

            if (effectType === 'apply_status') {
                const statusTargets =
                    effect?.scope === 'self' && effect?.condition?.scope === 'target'
                        ? filterHelpfulImmuneRecipients({
                              effect,
                              recipients: reflectRecipients(selectedTargets),
                              actingUsername,
                          })
                        : resolveRecipients(effect);
                const recipients = statusTargets;
                recipients.forEach((recipient) => {
                    if (skillCancelledByEvade) return;
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    if (rollPerRecipient && Number.isFinite(chance) && chance >= 0 && chance < 100) {
                        if (!rollPercentSuccess(chance)) return;
                    }
                    if (rollPerRecipient && Number.isFinite(activationChance)) {
                        if (!rollPercentSuccess(activationChance)) return;
                    }
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const appliesToSelf = (effect?.scope === 'self' || effect?.applyToSource === true) &&
                        !(allSkillsBlind && confusedTarget);
                    const destinationState = appliesToSelf ? actorState : targetState;
                    if (
                        doesEffectTargetHelpfulRecipient({ effect, recipient, actingUsername }) &&
                        !doesEffectIgnoreHelpfulInvulnerability(effect) &&
                        isUnitInvulnerableToHelpfulSkills(recipient.unit)
                    ) {
                        return;
                    }
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState: destinationState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: appliesToSelf ? false : recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (
                        !appliesToSelf &&
                        !Boolean(effect?.metadata?.cannotBeEvaded) &&
                        shouldCancelByEvade(recipient)
                    ) {
                        return;
                    }
                    const targetHasHarmfulEffectImmunity = hasStatusMetadataFlag(
                        destinationState,
                        'invulnerableToHarmfulEffects'
                    );
                    if (!appliesToSelf && isHarmfulEffect(effect)) {
                        if (targetHasHarmfulEffectImmunity) {
                            return;
                        }
                        if (skillCannotBeCountered) {
                            // This skill bypasses reactive counter mechanics.
                        } else {
                        const counterCancelled = maybeTriggerReactiveDefenses({
                            match,
                            turnMarker,
                            actingUsername,
                            recipient,
                            actorUnit,
                            skillClasses: skill.classes || [],
                            skillIsHarmful: skillHasHarmfulEffects(skill),
                            sourceSkillId: skill.id || null,
                            skill,
                            characters,
                        });
                        if (counterCancelled) {
                            skillCancelledByEvade = true;
                            pendingDamage.clear();
                            return;
                        }
                        }
                    }
                    if (
                        effect.applyPolicy === 'if_missing_at_cast_start' &&
                        effect.scope === 'self' &&
                        castStartStatusIds.has(effect.statusId)
                    ) {
                        return;
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    if (targetHasHarmfulEffectImmunity && isHarmfulEffect(effect)) {
                        return;
                    }
                    let runtimeStatusId = effect.statusId;
                    let runtimeDuration = effect.duration;
                    let runtimeMetadata = effect.metadata || {};
                    // A control skill ends when its user is stunned in a way that would stop them using
                    // it, so its statuses carry the skill's classes and whether it is harmful.
                    if (String(runtimeMetadata?.ongoingClass || '').trim().toLowerCase() === 'control') {
                        runtimeMetadata = {
                            ...runtimeMetadata,
                            controlSkillClasses: (Array.isArray(skill?.classes) ? skill.classes : [])
                                .map((entry) => String(entry || '').trim().toLowerCase()).filter(Boolean),
                            controlSkillHarmful: skillHasHarmfulEffects(skill),
                        };
                    }
                    if (runtimeMetadata?.repeatTargetControl && typeof runtimeMetadata.repeatTargetControl === 'object') {
                        const control = runtimeMetadata.repeatTargetControl;
                        const trackerStatusId =
                            typeof control?.trackerStatusId === 'string' && control.trackerStatusId
                                ? control.trackerStatusId
                                : 'repeat_target_tracker';
                        const trackerDuration = Math.max(1, Number(control?.trackerDuration) || 99);
                        const lockStatusId =
                            typeof control?.lockStatusId === 'string' && control.lockStatusId
                                ? control.lockStatusId
                                : 'random_skill_lock';
                        const silenceStatusId =
                            typeof control?.silenceStatusId === 'string' && control.silenceStatusId
                                ? control.silenceStatusId
                                : 'silence_non_damage';
                        const lastTargetStatus = (Array.isArray(actorState.statuses) ? actorState.statuses : []).find(
                            (status) =>
                                status?.id === trackerStatusId &&
                                (Number(status?.remainingTurns) || 0) > 0
                        );
                        const sameTargetAsLastCast =
                            lastTargetStatus?.metadata?.lastTargetUsername === recipient.username &&
                            Number(lastTargetStatus?.metadata?.lastTargetSlot) === Number(recipient.slot);
                        if (sameTargetAsLastCast) {
                            runtimeStatusId = silenceStatusId;
                            runtimeMetadata = {
                                silenceNonDamageEffects: true,
                                harmful: true,
                                tooltipText:
                                    (typeof control?.silenceTooltipText === 'string' && control.silenceTooltipText) ||
                                    'Silenced: only damage effects from this character\'s skills will work.',
                            };
                            consumeStatus(actorState, trackerStatusId);
                        } else {
                            const targetCharacter =
                                Number.isInteger(recipient?.unit?.rosterIndex) &&
                                Array.isArray(characters)
                                    ? characters[recipient.unit.rosterIndex]
                                    : null;
                            const activeIndices = getCharacterActiveSkillIndices(targetCharacter);
                            const chosenIndex = activeIndices.length
                                ? activeIndices[Math.floor(Math.random() * activeIndices.length)]
                                : null;
                            runtimeStatusId = lockStatusId;
                            const lockTooltipTemplate =
                                typeof control?.lockTooltipTextTemplate === 'string' &&
                                control.lockTooltipTextTemplate
                                    ? control.lockTooltipTextTemplate
                                    : 'Skill slot {slot} is unusable this turn.';
                            runtimeMetadata = {
                                harmful: true,
                                cannotUseSkillIndices: Number.isInteger(chosenIndex) ? [chosenIndex] : [],
                                tooltipText: Number.isInteger(chosenIndex)
                                    ? lockTooltipTemplate.replace(/\{slot\}/g, String(chosenIndex + 1))
                                    : 'A random skill is unusable this turn.',
                            };
                        }
                        if (!sameTargetAsLastCast) {
                            const trackerTooltipText =
                                typeof control?.trackerTooltipText === 'string' && control.trackerTooltipText
                                    ? control.trackerTooltipText
                                    : null;
                            applyStatus({
                                targetState: actorState,
                                statusId: trackerStatusId,
                                duration: trackerDuration,
                                sourceSkillId: skill.id || null,
                                sourceUsername: actingUsername,
                                sourceSlot: actorSlot,
                                metadata: {
                                    lastTargetUsername: recipient.username,
                                    lastTargetSlot: recipient.slot,
                                    ...(trackerTooltipText ? { tooltipText: trackerTooltipText } : {}),
                                },
                                fresh: false,
                            });
                        }
                    }
                    const targetStatusClassDebuff = runtimeMetadata?.damageDebuffBySkillClassFromTargetStatus;
                    if (targetStatusClassDebuff?.statusId && targetStatusClassDebuff?.metadataKey) {
                        const matchedStatus = (targetState.statuses || []).find((entry) =>
                            entry?.id === targetStatusClassDebuff.statusId &&
                            (Number(entry.remainingTurns) || 0) > 0 &&
                            entry.sourceUsername === actingUsername && entry.sourceSlot === actorSlot
                        );
                        const bonus = Math.max(0, Number(matchedStatus?.metadata?.[targetStatusClassDebuff.metadataKey]) || 0);
                        if (bonus > 0) {
                            const classDebuffs = { ...(runtimeMetadata.damageDebuffBySkillClass || {}) };
                            (targetStatusClassDebuff.classes || []).forEach((className) => {
                                classDebuffs[className] = Math.max(0, Number(classDebuffs[className]) || 0) + bonus;
                            });
                            runtimeMetadata = { ...runtimeMetadata, damageDebuffBySkillClass: classDebuffs,
                                tooltipText: `This character deals ${Math.max(0, Number(runtimeMetadata.damageDebuffBySkillClass?.physical) || 0) + bonus} less Physical and Chakra damage.`,
                            };
                        }
                    }
                    // Mental Overwhelm: stun the target with the same locks it used on the caster's team.
                    const copyStunLocksFrom = runtimeMetadata?.copyStunLocksFromTargetStatusId;
                    if (typeof copyStunLocksFrom === 'string' && copyStunLocksFrom) {
                        const recorded = (targetState.statuses || []).find((entry) =>
                            entry?.id === copyStunLocksFrom && (Number(entry.remainingTurns) || 0) > 0);
                        const {
                            copyStunLocksFromTargetStatusId: _copyKey, tooltipTextTemplate: template, ...rest
                        } = runtimeMetadata;
                        const locks = mergeStunLocks({}, recorded?.metadata?.recordedStunLocks || {});
                        runtimeMetadata = { ...rest, ...locks };
                        if (typeof template === 'string' && template) {
                            runtimeMetadata.tooltipText = renderTooltipTemplate(template,
                                { stunLocks: describeStunLocks(locks) });
                        }
                    }
                    const extraDuration = getAdditionalIncomingStatusDuration({
                        targetState: destinationState,
                        incomingStatusId: runtimeStatusId,
                        incomingMetadata: runtimeMetadata,
                    });
                    if (extraDuration > 0) {
                        runtimeDuration = Math.max(0, Number(runtimeDuration) || 0) + extraDuration;
                    }
                    const outgoingExtraDuration = getSkillSpecificDurationBonus(actorState, skill.id || null);
                    if (outgoingExtraDuration > 0) {
                        runtimeDuration = Math.max(0, Number(runtimeDuration) || 0) + outgoingExtraDuration;
                    }
                    if (
                        runtimeMetadata?.cannotBecomeInvulnerable &&
                        runtimeMetadata?.turnDurationAnchor !== 'source_turn'
                    ) {
                        runtimeMetadata = {
                            ...(runtimeMetadata || {}),
                            turnDurationAnchor: 'source_turn',
                            triggerOnApply:
                                runtimeMetadata?.triggerOnApply === undefined
                                    ? false
                                    : runtimeMetadata.triggerOnApply,
                        };
                    }
                    // "This skill is invisible" (skill.invisible): its statuses are hidden from the
                    // other team (shown again by "See invisible skills").
                    if (skill?.invisible) {
                        const onEnemy = !appliesToSelf && recipient.username !== actingUsername;
                        runtimeMetadata = { ...(runtimeMetadata || {}), invisible: true,
                            ...(onEnemy ? { hideTooltipFromUnitOwner: true } : { hideTooltipFromEnemy: true }) };
                    }
                    runtimeMetadata = promotePartialStunForTarget(destinationState, runtimeStatusId, runtimeMetadata);
                    const applyingStun =
                        runtimeStatusId === 'stunned' ||
                        Boolean(runtimeMetadata?.cannotUseSkills) ||
                        Boolean(runtimeMetadata?.cannotUseHarmfulSkills) ||
                        Boolean(runtimeMetadata?.cannotUseNonMentalSkills) ||
                        Boolean(runtimeMetadata?.cannotUseNonStrategicSkills) ||
                        Boolean(runtimeMetadata?.useChosenSkillClassForCannotUseSkillClasses) ||
                        (Array.isArray(runtimeMetadata?.cannotUseSkillIndices) &&
                            runtimeMetadata.cannotUseSkillIndices.length > 0) ||
                        (Array.isArray(runtimeMetadata?.cannotUseSkillClasses) &&
                            runtimeMetadata.cannotUseSkillClasses.length > 0);
                    const stunImmunityDisabled =
                        Boolean(runtimeMetadata?.cannotIgnoreStuns) ||
                        hasStatusMetadataFlag(destinationState, 'cannotIgnoreStuns');
                    const ignoresThisPartialStun = applyingStun &&
                        isPartialStunMetadata(runtimeStatusId, runtimeMetadata) &&
                        hasStatusMetadataFlag(destinationState, 'ignoresPartialStuns');
                    if (
                        applyingStun &&
                        (hasStatusMetadataFlag(destinationState, 'cannotBeStunned') || ignoresThisPartialStun) &&
                        !stunImmunityDisabled
                    ) {
                        // Keep stun feedback visible, but strip all functional stun locks.
                        applyStatus({
                            targetState: destinationState,
                            statusId: 'stun_ignored_notification',
                            duration: Math.max(0, Number(runtimeDuration) || 0),
                            sourceSkillId: effect?.sourceSkillId || skill.id || null,
                            sourceUsername: actingUsername,
                            sourceSlot: actorSlot,
                            metadata: {
                                harmful: Boolean(runtimeMetadata?.harmful),
                                tooltipText:
                                    (typeof runtimeMetadata?.tooltipText === 'string' &&
                                        runtimeMetadata.tooltipText) ||
                                    'This character is stunned.',
                            },
                            fresh: false,
                        });
                        return;
                    }
                    if (runtimeStatusId === 'mind_body_switch_lock' || Boolean(runtimeMetadata?.taunt)) {
                        runtimeMetadata = {
                            ...(runtimeMetadata || {}),
                            cannotTargetAlliesOfUsername: actingUsername,
                            allowedTargetSlot: actorSlot,
                        };
                    }
                    const sourceSkillClassesSnapshot = (Array.isArray(skill?.classes) ? skill.classes : [])
                        .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                        .filter(Boolean);
                    if (sourceSkillClassesSnapshot.length > 0) {
                        runtimeMetadata = {
                            ...(runtimeMetadata || {}),
                            _sourceSkillClasses: sourceSkillClassesSnapshot,
                        };
                    }
                    const copySourceCurrentHpToKeys = Array.isArray(runtimeMetadata?.copySourceCurrentHpToKeys)
                        ? runtimeMetadata.copySourceCurrentHpToKeys.filter(
                              (key) => typeof key === 'string' && key
                          )
                        : [];
                    if (copySourceCurrentHpToKeys.length > 0) {
                        const sourceCurrentHp = Math.max(0, Number(actorUnit?.hp) || 0);
                        const nextMetadata = {
                            ...(runtimeMetadata || {}),
                        };
                        copySourceCurrentHpToKeys.forEach((key) => {
                            nextMetadata[key] = sourceCurrentHp;
                        });
                        runtimeMetadata = nextMetadata;
                    }
                    const copyTargetSlotToKeys = Array.isArray(runtimeMetadata?.copyTargetSlotToKeys)
                        ? runtimeMetadata.copyTargetSlotToKeys.filter((key) => typeof key === 'string' && key)
                        : [];
                    if (copyTargetSlotToKeys.length > 0) {
                        const nextMetadata = {
                            ...(runtimeMetadata || {}),
                        };
                        copyTargetSlotToKeys.forEach((key) => {
                            nextMetadata[key] = recipient.slot;
                        });
                        runtimeMetadata = nextMetadata;
                    }
                    const copyTargetUsernameToKeys = Array.isArray(runtimeMetadata?.copyTargetUsernameToKeys)
                        ? runtimeMetadata.copyTargetUsernameToKeys.filter((key) => typeof key === 'string' && key)
                        : [];
                    if (copyTargetUsernameToKeys.length > 0) {
                        const nextMetadata = {
                            ...(runtimeMetadata || {}),
                        };
                        copyTargetUsernameToKeys.forEach((key) => {
                            nextMetadata[key] = recipient.username;
                        });
                        runtimeMetadata = nextMetadata;
                    }
                    const copyTargetTotalSkillUseCountToKeys = Array.isArray(
                        runtimeMetadata?.copyTargetTotalSkillUseCountToKeys
                    )
                        ? runtimeMetadata.copyTargetTotalSkillUseCountToKeys.filter(
                              (key) => typeof key === 'string' && key
                          )
                        : [];
                    if (copyTargetTotalSkillUseCountToKeys.length > 0) {
                        const recipientState = ensureUnitStateShape(recipient.unit);
                        const currentCount = Number(recipientState?.totalSkillUseCount) || 0;
                        const nextMetadata = {
                            ...(runtimeMetadata || {}),
                        };
                        copyTargetTotalSkillUseCountToKeys.forEach((key) => {
                            nextMetadata[key] = currentCount;
                        });
                        runtimeMetadata = nextMetadata;
                    }
                    const copyTargetKeyToKeys = Array.isArray(runtimeMetadata?.copyTargetKeyToKeys)
                        ? runtimeMetadata.copyTargetKeyToKeys.filter((key) => typeof key === 'string' && key)
                        : [];
                    if (copyTargetKeyToKeys.length > 0) {
                        const targetKey = `${recipient.username}:${recipient.slot}`;
                        const nextMetadata = {
                            ...(runtimeMetadata || {}),
                        };
                        copyTargetKeyToKeys.forEach((key) => {
                            nextMetadata[key] = targetKey;
                        });
                        runtimeMetadata = nextMetadata;
                    }
                    const scaleFromSourceStatusMetadata =
                        runtimeMetadata?.scaleFromSourceStatusMetadata &&
                        typeof runtimeMetadata.scaleFromSourceStatusMetadata === 'object'
                            ? runtimeMetadata.scaleFromSourceStatusMetadata
                            : null;
                    if (scaleFromSourceStatusMetadata?.statusId && scaleFromSourceStatusMetadata?.metadataKey) {
                        const sourceStatus = (Array.isArray(actorState?.statuses) ? actorState.statuses : []).find(
                            (entry) =>
                                entry?.id === scaleFromSourceStatusMetadata.statusId &&
                                (Number(entry?.remainingTurns) || 0) > 0
                        );
                        const sourceValue = Math.max(
                            0,
                            Number(sourceStatus?.metadata?.[scaleFromSourceStatusMetadata.metadataKey]) || 0
                        );
                        const multiplier = Number(scaleFromSourceStatusMetadata.multiplier) || 0;
                        const targetKeys = Array.isArray(scaleFromSourceStatusMetadata.targetKeys)
                            ? scaleFromSourceStatusMetadata.targetKeys.filter((key) => typeof key === 'string' && key)
                            : [];
                        if (targetKeys.length > 0) {
                            const nextMetadata = {
                                ...(runtimeMetadata || {}),
                            };
                            targetKeys.forEach((key) => {
                                nextMetadata[key] = (scaleFromSourceStatusMetadata.addToTargetKeys
                                    ? Math.max(0, Number(nextMetadata[key]) || 0) : 0) + sourceValue * multiplier;
                            });
                            runtimeMetadata = nextMetadata;
                        }
                    }
                    if (runtimeMetadata?.uniqueEnemyMarkFromSource && recipient.username !== actingUsername) {
                        const enemyUnits = Array.isArray(match.board?.[recipient.username])
                            ? match.board[recipient.username]
                            : [];
                        enemyUnits.forEach((enemyUnit, enemySlot) => {
                            if (!enemyUnit || enemyUnit.alive === false) return;
                            if (enemySlot === recipient.slot) return;
                            const enemyState = ensureUnitStateShape(enemyUnit);
                            enemyState.statuses = (Array.isArray(enemyState.statuses) ? enemyState.statuses : []).filter(
                                (entry) =>
                                    !(
                                        entry?.id === runtimeStatusId &&
                                        entry?.sourceUsername === actingUsername &&
                                        Number(entry?.sourceSlot) === actorSlot
                                    )
                            );
                        });
                    }
                    const passiveDefenseBonus = (actorState.statuses || []).reduce((sum, status) =>
                        (Number(status?.remainingTurns) || 0) > 0 && status?.metadata?.passive === true
                            ? sum + Math.max(0, Number(status.metadata.destructibleDefenseBonusGranted) || 0)
                            : sum,
                    0);
                    if (passiveDefenseBonus > 0 && recipient.username === actingUsername &&
                        (Number(runtimeMetadata?.destructibleDefensePoints) || 0) > 0) {
                        runtimeMetadata = {
                            ...runtimeMetadata,
                            destructibleDefensePoints:
                                Math.max(0, Number(runtimeMetadata.destructibleDefensePoints) || 0) + passiveDefenseBonus,
                        };
                    }
                    applyStatus({
                        targetState: destinationState,
                        statusId: runtimeStatusId,
                        duration: runtimeDuration,
                        sourceSkillId: effect?.sourceSkillId || skill.id || null,
                        sourceUsername: actingUsername,
                        sourceSlot: actorSlot,
                        metadata: runtimeMetadata,
                        fresh:
                            appliesToSelf || recipient.username === actingUsername ||
                            Boolean(runtimeMetadata?.freezeCooldowns) ||
                            (runtimeMetadata?.turnDurationAnchor === 'source_turn' &&
                                !runtimeMetadata?.triggerOnApply),
                    });
                    const healingBlock = actingCharacter?.passive?.healingBlockOnStun;
                    const hasPassive = (actorState.statuses || []).some((status) =>
                        status?.metadata?.passive === true &&
                        status?.metadata?.sourceSkillName === actingCharacter?.passive?.name &&
                        (Number(status.remainingTurns) || 0) > 0
                    );
                    if (applyingStun && healingBlock?.statusId && hasPassive &&
                        destinationState.statuses.some((status) =>
                            status?.id === runtimeStatusId && status.sourceUsername === actingUsername &&
                            status.sourceSlot === actorSlot && (Number(status.remainingTurns) || 0) > 0
                        )) {
                        applyStatus({
                            targetState: destinationState, statusId: healingBlock.statusId,
                            duration: healingBlock.duration || 1, sourceSkillId: skill.id || null,
                            sourceUsername: actingUsername, sourceSlot: actorSlot,
                            metadata: { harmful: true, healReceivedMultiplier: 0,
                                turnDurationAnchor: 'source_turn',
                                tooltipText: 'Demon of the Ice: this character cannot be healed.' },
                            fresh: true,
                        });
                    }
                    // Character Rules: "when this status is applied" (placed by this skill).
                    {
                        const placed = destinationState.statuses.find((status) => status?.id === runtimeStatusId &&
                            status.sourceUsername === actingUsername && status.sourceSlot === actorSlot &&
                            (Number(status.remainingTurns) || 0) > 0);
                        if (placed && hasRules(placed)) {
                            ruleRunner().fireStatus({ match, event: 'statusApplied',
                                username: appliesToSelf ? actingUsername : recipient.username,
                                slot: appliesToSelf ? actorSlot : recipient.slot, status: placed });
                        }
                    }
                    if (applyingStun) {
                        applyPassiveStunDamage({
                            match, sourceUsername: actingUsername, sourceSlot: actorSlot,
                            sourceSkillId: skill.id || null, targetUnit: recipient.unit,
                            targetUsername: recipient.username, targetSlot: recipient.slot,
                            statusId: runtimeStatusId,
                        });
                    }
                    if (Boolean(runtimeMetadata?.removeEnemyAfflictionStatusesOnApply)) {
                        cleanseEnemyAfflictionStatuses(
                            recipient.unit,
                            recipient.username,
                            runtimeMetadata?.removeEnemyAfflictionStatusesOnApplyCount
                        );
                    }
                    if (
                        runtimeMetadata?.refreshSameStatusOnEnemyTeam &&
                        recipient.username &&
                        recipient.username !== actingUsername &&
                        runtimeStatusId
                    ) {
                        refreshStatusOnTeam({
                            match,
                            username: recipient.username,
                            statusId: runtimeStatusId,
                            duration: runtimeDuration,
                        });
                    }
                });
                return;
            }

            if (effectType === 'execute_below_hp') {
                const recipients = resolveRecipients(effect);
                const threshold = Math.max(0, Number(effect?.threshold) || 0);
                recipients.forEach((recipient) => {
                    if (skillCancelledByEvade) return;
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (!Boolean(effect?.metadata?.cannotBeEvaded) && shouldCancelByEvade(recipient)) {
                        return;
                    }
                    const hp = Math.max(0, Number(recipient.unit.hp) || 0);
                    if (hp > threshold || isUnitImmortal(recipient.unit)) return;
                    recipient.unit.hp = 0;
                    recipient.unit.alive = false;
                    triggerTeamMemberDeathHooks({
                        match,
                        deadUsername: recipient.username,
                        deadSlot: recipient.slot,
                    });
                    triggerOwnerDeathHooks({
                        unit: recipient.unit,
                        match,
                        username: recipient.username,
                        slot: recipient.slot,
                    });
                });
                return;
            }

            if (effectType === 'extend_status') {
                const recipients = resolveRecipients(effect);
                const targetStatusId = effect?.targetStatusId;
                const amount = Math.max(0, Number(effect?.amount) || 0);
                if (!targetStatusId || amount <= 0) return;
                const condition = effect?.condition;
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (condition?.statusId) {
                        if (
                            !doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            })
                        )
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    const status = Array.isArray(targetState.statuses)
                        ? targetState.statuses.find(
                              (entry) =>
                                  entry?.id === targetStatusId && (Number(entry?.remainingTurns) || 0) > 0
                          )
                        : null;
                    if (!status) return;
                    status.remainingTurns = (Number(status.remainingTurns) || 0) + amount;
                });
                return;
            }

            if (effectType === 'heal') {
                const recipients = resolveRecipients(effect);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    applyHealToUnit(
                        recipient.unit,
                        resolveScalarEffectAmount({
                            effect,
                            actorUnit,
                            targetUnit: recipient.unit,
                        }) + getSkillSpecificHealingBonus(actorState, skill.id) +
                            getSourceLowHealthHealingBonus({
                                match,
                                sourceUsername: actingUsername,
                                sourceSlot: actorSlot,
                                targetUnit: recipient.unit,
                            })
                    );
                });
                return;
            }

            if (effectType === 'set_hp_from_snapshot') {
                const recipients = resolveRecipients(effect);
                const snapshotKey =
                    typeof effect?.snapshotKey === 'string' ? effect.snapshotKey.trim() : '';
                if (!snapshotKey) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.unit) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    setUnitHpFromSnapshot(recipient.unit, snapshotKey);
                });
                return;
            }

            if (effectType === 'HealthLoss') {
                const recipients = resolveRecipients(effect);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    const condition = effect?.condition;
                    if (
                        condition &&
                        !doesEffectConditionMatch({
                            condition,
                            actorState,
                            targetState,
                            actorUnit,
                            actorUsername: actingUsername,
                            targetUnit: recipient.unit,
                            targetUsername: recipient.username,
                        })
                    ) {
                        return;
                    }
                    applyHealthLossToUnit(
                        recipient.unit,
                        resolveScalarEffectAmount({
                            effect,
                            actorUnit,
                            targetUnit: recipient.unit,
                        }),
                        {
                            match,
                            targetUsername: recipient.username,
                            targetSlot: recipient.slot,
                        }
                    );
                });
                return;
            }

            if (effectType === 'destroy_destructible_defense') {
                const recipients = resolveRecipients(effect);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    const points = Number(effect?.amount);
                    destroyAllDestructibleDefenseOnUnit(
                        recipient.unit,
                        Number.isFinite(points) ? Math.max(0, points) : Infinity,
                        { match, sourceUsername: actingUsername, sourceSlot: actorSlot,
                            targetUsername: recipient.username }
                    );
                });
                return;
            }

            if (effectType === 'cleanse_harmful') {
                const recipients = resolveRecipients(effect);
                const condition = effect?.condition;
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (
                        condition &&
                        !doesEffectConditionMatch({
                            condition,
                            actorState,
                            targetState,
                            actorUnit,
                            actorUsername: actingUsername,
                            targetUnit: recipient.unit,
                            targetUsername: recipient.username,
                        })
                    ) {
                        return;
                    }
                    cleanseHarmfulStatuses(recipient.unit, effect.count);
                });
                return;
            }

            if (effectType === 'cleanse_statuses') {
                const cleanseTargets =
                    effect?.scope === 'self' && effect?.condition?.scope === 'target'
                        ? reflectRecipients(selectedTargets)
                        : resolveRecipients(effect);
                const recipients = cleanseTargets;
                const maxCountRaw = Number(effect?.count);
                const maxCount = Number.isFinite(maxCountRaw) && maxCountRaw >= 0 ? Math.floor(maxCountRaw) : 0;
                const removeAll = maxCount <= 0;
                const sourceRelation =
                    typeof effect?.sourceRelation === 'string' ? effect.sourceRelation.trim().toLowerCase() : 'any';
                const exactStatusIds = [
                    ...(typeof effect?.statusId === 'string' && effect.statusId ? [effect.statusId] : []),
                    ...(Array.isArray(effect?.statusIdsAny)
                        ? effect.statusIdsAny.filter((entry) => typeof entry === 'string' && entry)
                        : []),
                ];
                const metadataAny = Array.isArray(effect?.metadataAny)
                    ? effect.metadataAny.filter((entry) => typeof entry === 'string' && entry)
                    : [];
                const sourceSkillClassesAny = Array.isArray(effect?.sourceSkillClassesAny)
                    ? effect.sourceSkillClassesAny
                          .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                          .filter(Boolean)
                    : [];

                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const appliesToSelf = effect?.scope === 'self';
                    const destinationUnit = appliesToSelf ? actorUnit : recipient.unit;
                    if (!destinationUnit || destinationUnit.alive === false) return;
                    const targetState = ensureUnitStateShape(destinationUnit);
                    const conditionTargetState = ensureUnitStateShape(recipient.unit);
                    const condition = effect?.condition;
                    if (condition) {
                        if (
                            !doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState: conditionTargetState,
                                actorUnit,
                                targetUnit: recipient.unit,
                                actorUsername: actingUsername,
                                targetUsername: recipient.username,
                            })
                        ) {
                            return;
                        }
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? conditionTargetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    let removed = 0;
                    const targetUsername = appliesToSelf ? actingUsername : recipient.username || '';
                    targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter(
                        (status) => {
                            if (!status || (Number(status?.remainingTurns) || 0) <= 0) return true;
                            if (status?.metadata?.passive === true || status?.metadata?.cannotBeCleansed === true) return true;
                            if (!removeAll && removed >= maxCount) return true;

                            const sourceUsername = status?.sourceUsername || '';
                            const fromEnemy =
                                Boolean(sourceUsername) && Boolean(targetUsername) && sourceUsername !== targetUsername;
                            const fromAlly =
                                Boolean(sourceUsername) && Boolean(targetUsername) && sourceUsername === targetUsername;
                            if (sourceRelation === 'enemy' && !fromEnemy) return true;
                            if (sourceRelation === 'ally' && !fromAlly) return true;
                            if (exactStatusIds.length > 0 && !exactStatusIds.includes(status?.id)) return true;
                            if (Boolean(effect?.harmfulOnly || effect?.metadata?.cleanseHarmfulOnly) && !Boolean(status?.metadata?.harmful)) return true;
                            if (metadataAny.length > 0) {
                                const metadata = status?.metadata || {};
                                const hasAny = metadataAny.some((key) => Boolean(metadata?.[key]));
                                if (!hasAny) return true;
                            }
                            if (sourceSkillClassesAny.length > 0) {
                                const stamped = Array.isArray(status?.metadata?._sourceSkillClasses)
                                    ? status.metadata._sourceSkillClasses
                                          .map((entry) =>
                                              typeof entry === 'string' ? entry.trim().toLowerCase() : ''
                                          )
                                          .filter(Boolean)
                                    : [];
                                if (stamped.length > 0) {
                                    const stampedMatch = sourceSkillClassesAny.some((entry) => stamped.includes(entry));
                                    if (!stampedMatch) return true;
                                } else {
                                const sourceSkillId =
                                    typeof status?.sourceSkillId === 'string' ? status.sourceSkillId : '';
                                const sourceUser = typeof status?.sourceUsername === 'string' ? status.sourceUsername : '';
                                const sourceSlot = Number.isInteger(status?.sourceSlot)
                                    ? Number(status.sourceSlot)
                                    : null;
                                if (!sourceSkillId || !sourceUser || !Number.isInteger(sourceSlot)) return true;
                                const sourceUnit = match?.board?.[sourceUser]?.[sourceSlot] || null;
                                if (!sourceUnit || sourceUnit.alive === false) return true;
                                const rosterIndex = Number.isInteger(sourceUnit?.rosterIndex)
                                    ? Number(sourceUnit.rosterIndex)
                                    : null;
                                const sourceCharacter =
                                    Number.isInteger(rosterIndex) && Array.isArray(characters)
                                        ? characters[rosterIndex]
                                        : null;
                                const sourceSkill = Array.isArray(sourceCharacter?.skills)
                                    ? sourceCharacter.skills.find((entry) => entry?.id === sourceSkillId)
                                    : null;
                                const classSet = getSkillClassSet(sourceSkill?.classes || []);
                                const matchesClass = sourceSkillClassesAny.some((entry) => classSet.has(entry));
                                if (!matchesClass) return true;
                                }
                            }

                            removed += 1;
                            return false;
                        }
                    );
                });
                return;
            }

            if (effectType === 'remove_random_chakra') {
                const recipients = resolveRecipients(effect);
                const amount = Math.max(0, Number(effect?.amount) || 0);
                if (amount <= 0) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.username) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    const lossAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount,
                    });
                    if (lossAmount <= 0) return;
                    removeRandomChakraFromMatch({
                        match,
                        username: recipient.username,
                        amount: lossAmount,
                        source: { username: actingUsername, slot: actorSlot },
                    });
                });
                return;
            }

            if (effectType === 'modify_cooldowns') {
                const recipients = resolveRecipients(effect);
                const amount = Number(effect?.amount) || 0;
                const operation =
                    typeof effect?.operation === 'string' ? effect.operation.trim().toLowerCase() : 'add';
                if (!Number.isFinite(amount)) return;
                if (operation !== 'set' && amount === 0) return;
                const includeAllCharacterSkills =
                    Boolean(effect?.includeAllCharacterSkills) ||
                    Boolean(effect?.metadata?.includeAllCharacterSkills);
                const explicitSkillIds = Array.isArray(effect?.skillIds)
                    ? effect.skillIds.filter((entry) => typeof entry === 'string' && entry)
                    : [];
                recipients.forEach((recipient) => {
                    if (skillCancelledByEvade) return;
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    if (rollPerRecipient && Number.isFinite(chance) && chance >= 0 && chance < 100) {
                        if (!rollPercentSuccess(chance)) return;
                    }
                    if (rollPerRecipient && Number.isFinite(activationChance)) {
                        if (!rollPercentSuccess(activationChance)) return;
                    }
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const appliesToSelf = effect?.scope === 'self';
                    const destinationState = appliesToSelf ? actorState : targetState;
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState: destinationState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: appliesToSelf ? false : recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    if (!appliesToSelf && (operation === 'set' || amount > 0) &&
                        ignoresNonDamageEffectsFrom(targetState, actingUsername)) {
                        return;
                    }
                    if (
                        !appliesToSelf &&
                        !Boolean(effect?.metadata?.cannotBeEvaded) &&
                        shouldCancelByEvade(recipient)
                    ) {
                        return;
                    }
                    if (!appliesToSelf && isHarmfulEffect(effect)) {
                        if (skillCannotBeCountered) {
                            // This skill bypasses reactive counter mechanics.
                        } else {
                        const counterCancelled = maybeTriggerReactiveDefenses({
                            match,
                            turnMarker,
                            actingUsername,
                            recipient,
                            actorUnit,
                            skillClasses: skill.classes || [],
                            skillIsHarmful: skillHasHarmfulEffects(skill),
                            sourceSkillId: skill.id || null,
                            skill,
                            characters,
                        });
                        if (counterCancelled) {
                            skillCancelledByEvade = true;
                            pendingDamage.clear();
                            return;
                        }
                        }
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    const destinationUnit = appliesToSelf ? actorUnit : recipient.unit;
                    const cooldowns =
                        destinationState.cooldowns && typeof destinationState.cooldowns === 'object'
                            ? destinationState.cooldowns
                            : {};
                    const skillIds = new Set(explicitSkillIds);
                    if (!explicitSkillIds.length) {
                        Object.keys(cooldowns).forEach((skillId) => {
                            if (skillId) {
                                skillIds.add(skillId);
                            }
                        });
                        if (includeAllCharacterSkills) {
                            getCharacterCooldownSkillIds({ characters, unit: destinationUnit }).forEach((skillId) => {
                                skillIds.add(skillId);
                            });
                        }
                    }
                    let raised = 0;
                    skillIds.forEach((skillId) => {
                        const current = Math.max(0, Number(cooldowns[skillId]) || 0);
                        let next = current;
                        if (operation === 'set') {
                            next = Math.max(0, amount);
                        } else if (operation === 'max') {
                            next = Math.max(current, Math.max(0, amount));
                        } else if (operation === 'min') {
                            next = Math.max(0, Math.min(current, amount));
                        } else {
                            next = Math.max(0, current + amount);
                        }
                        if (next > current) raised += 1;
                        if (next <= 0) {
                            delete cooldowns[skillId];
                        } else {
                            cooldowns[skillId] = next;
                        }
                    });
                    destinationState.cooldowns = cooldowns;
                    // Character Rules: this team increased enemy cooldowns (once per enemy per effect).
                    if (raised > 0 && !appliesToSelf && recipient.username !== actingUsername) {
                        fireSuccessEvent(match, 'cooldownIncreased', { actorUsername: actingUsername, actorSlot, amount: raised });
                    }
                });
                return;
            }

            if (effectType === 'trigger_status_effects') {
                const recipients = resolveRecipients(effect);
                const requestedStatusIds = [
                    ...(typeof effect?.statusId === 'string' && effect.statusId ? [effect.statusId] : []),
                    ...(Array.isArray(effect?.statusIdsAny)
                        ? effect.statusIdsAny.filter((entry) => typeof entry === 'string' && entry)
                        : []),
                ];
                if (!requestedStatusIds.length) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const matchedStatuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter(
                        (status) =>
                            requestedStatusIds.includes(status?.id) && (Number(status?.remainingTurns) || 0) > 0
                    );
                    if (!matchedStatuses.length) return;
                    matchedStatuses.forEach((matchedStatus) => {
                        triggerStoredStatusEffects({
                            match,
                            status: matchedStatus,
                            targetUnit: recipient.unit,
                            targetState,
                            targetUsername: recipient.username,
                            targetSlot: recipient.slot,
                        });
                        if (Boolean(effect?.consumeMatchedStatus ?? true) && matchedStatus?.id) {
                            consumeStatus(targetState, matchedStatus.id);
                        }
                    });
                });
                return;
            }

            if (effectType === 'swap_positions') {
                const recipients = resolveRecipients(effect);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    swapBoardPositions({
                        match,
                        unitA: actorUnit,
                        unitB: recipient.unit,
                    });
                });
                return;
            }

            if (effectType === 'gain_chakra_by_last_skill') {
                const targetState = ensureUnitStateShape(actorUnit);
                const lastSkillStatus = Array.isArray(targetState.statuses)
                    ? targetState.statuses.find(
                          (status) =>
                              status?.id === effect?.statusId &&
                              (Number(status?.remainingTurns) || 0) > 0
                      )
                    : null;
                const lastSkillId =
                    typeof lastSkillStatus?.metadata?.lastSkillId === 'string'
                        ? lastSkillStatus.metadata.lastSkillId
                        : '';
                const map = effect?.map && typeof effect.map === 'object' ? effect.map : {};
                const chakraType = typeof map[lastSkillId] === 'string' ? map[lastSkillId] : '';
                if (!chakraType) return;
                applyChakraGainToMatch({
                    match,
                    username: actingUsername,
                    chakraType,
                    amount: effect?.amount || 1,
                });
                return;
            }

            if (effectType === 'add_counter') {
                // Character Rules: a skill adds to a counter (e.g. one more charge).
                ruleRunner().addCounterFromSkill({
                    match, username: actingUsername, slot: actorSlot, effect, sourceSkillId: skill?.id || null,
                });
                return;
            }
            if (effectType === 'gain_chakra') {
                const amount = Math.max(0, Number(effect?.amount) || 0);
                if (amount <= 0) return;
                // The gain goes to the user's team, so its condition is checked on the user
                // (e.g. Rasengan's chakra only once the Kyuubi has awakened).
                const condition = effect?.condition;
                if (condition) {
                    if (!doesEffectConditionMatch({
                        condition,
                        actorState,
                        targetState: actorState,
                        actorUnit,
                        targetUnit: actorUnit,
                        actorUsername: actingUsername,
                        targetUsername: actingUsername,
                    })) return;
                    if (condition.consumeOnMatch && condition.statusId) consumeStatus(actorState, condition.statusId);
                }
                const rawType = typeof effect?.chakraType === 'string' ? effect.chakraType.trim().toLowerCase() : '';
                if (rawType === 'random') {
                    for (let i = 0; i < amount; i += 1) {
                        const pick = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                        applyChakraGainToMatch({
                            match,
                            username: actingUsername,
                            chakraType: pick,
                            amount: 1,
                        });
                    }
                    return;
                }
                applyChakraGainToMatch({
                    match,
                    username: actingUsername,
                    chakraType: rawType,
                    amount,
                });
                return;
            }

            if (effectType === 'spend_all_chakra') {
                if (!match || !actingUsername) return;
                match.chakraPools = match.chakraPools || {};
                match.chakraPools[actingUsername] = createEmptyChakraCost();
                return;
            }

            if (effectType === 'drain_chakra_non_bloodline_from_target_to_self') {
                const recipients = resolveRecipients(effect);
                const maxAmount = Math.max(0, Number(effect?.amount) || 0);
                if (maxAmount <= 0) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.username || recipient.username === actingUsername) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount: maxAmount,
                    });
                    if (stealAmount <= 0) return;
                    match.chakraPools = match.chakraPools || {};
                    const targetPool = match.chakraPools[recipient.username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[actingUsername] || createEmptyChakraCost();
                    const nonBloodlineTypes = ['taijutsu', 'ninjutsu', 'genjutsu'].filter(
                        (type) => (Number(targetPool[type]) || 0) > 0
                    );
                    if (!nonBloodlineTypes.length) return;
                    for (let i = 0; i < stealAmount; i += 1) {
                        const available = ['taijutsu', 'ninjutsu', 'genjutsu'].filter(
                            (type) => (Number(targetPool[type]) || 0) > 0
                        );
                        if (!available.length) break;
                        const picked = available[Math.floor(Math.random() * available.length)];
                        targetPool[picked] = Math.max(0, (Number(targetPool[picked]) || 0) - 1);
                        sourcePool[picked] = (Number(sourcePool[picked]) || 0) + 1;
                    }
                    match.chakraPools[recipient.username] = targetPool;
                    match.chakraPools[actingUsername] = sourcePool;
                });
            }

            if (effectType === 'drain_chakra_random_from_target_to_self') {
                const recipients = resolveRecipients(effect);
                const maxAmount = Math.max(0, Number(effect?.amount) || 0);
                if (maxAmount <= 0) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.username || recipient.username === actingUsername) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount: maxAmount,
                    });
                    if (stealAmount <= 0) return;
                    match.chakraPools = match.chakraPools || {};
                    const targetPool = match.chakraPools[recipient.username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[actingUsername] || createEmptyChakraCost();
                    let transferred = 0;
                    for (let i = 0; i < stealAmount; i += 1) {
                        const available = chakraTypes.filter((type) => (Number(targetPool[type]) || 0) > 0);
                        if (!available.length) break;
                        const picked = available[Math.floor(Math.random() * available.length)];
                        targetPool[picked] = Math.max(0, (Number(targetPool[picked]) || 0) - 1);
                        sourcePool[picked] = (Number(sourcePool[picked]) || 0) + 1;
                        transferred += 1;
                    }
                    if (transferred > 0 && condition?.consumeOnSuccessfulTransfer && condition.statusId) {
                        const scopedState = condition.scope === 'target' ? targetState : actorState;
                        consumeStatus(scopedState, condition.statusId);
                    }
                    match.chakraPools[recipient.username] = targetPool;
                    match.chakraPools[actingUsername] = sourcePool;
                });
            }

            if (effectType === 'drain_chakra_specific_from_target_to_self') {
                const recipients = resolveRecipients(effect);
                const maxAmount = Math.max(0, Number(effect?.amount) || 0);
                const drainType =
                    typeof effect?.chakraType === 'string' ? effect.chakraType.trim().toLowerCase() : '';
                if (maxAmount <= 0 || !chakraTypes.includes(drainType)) return;
                recipients.forEach((recipient) => {
                    if (!recipient?.username || recipient.username === actingUsername) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) {
                        return;
                    }
                    const condition = effect?.condition;
                    if (condition) {
                        const conditionMatched = doesEffectConditionMatch({
                                condition,
                                actorState,
                                targetState,
                                actorUnit,
                                actorUsername: actingUsername,
                                targetUnit: recipient.unit,
                                targetUsername: recipient.username,
                            });
                        if (!conditionMatched)
                            return;
                        if (condition.consumeOnMatch && condition.statusId) {
                            const scope = condition.scope === 'target' ? 'target' : 'self';
                            const scopedState = scope === 'target' ? targetState : actorState;
                            consumeStatus(scopedState, condition.statusId);
                        }
                    }
                    match.chakraPools = match.chakraPools || {};
                    const targetPool = match.chakraPools[recipient.username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[actingUsername] || createEmptyChakraCost();
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount: maxAmount,
                    });
                    const available = Math.max(0, Number(targetPool[drainType]) || 0);
                    if (available <= 0 || stealAmount <= 0) return;
                    const drainAmount = Math.min(stealAmount, available);
                    targetPool[drainType] = available - drainAmount;
                    sourcePool[drainType] = (Number(sourcePool[drainType]) || 0) + drainAmount;
                    match.chakraPools[recipient.username] = targetPool;
                    match.chakraPools[actingUsername] = sourcePool;
                });
            }

            if (effectType === 'heal_missing_health_percent') {
                const recipients = resolveRecipients(effect);
                const percent = Math.max(0, Number(effect?.percent) || 0);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (
                        doesTargetIgnoreSkillByClass({
                            targetState,
                            skillClasses: skill.classes || [],
                            isEnemySkill: recipient.username !== actingUsername,
                        })
                    ) return;
                    const currentHp = Math.max(0, Number(recipient.unit.hp) || 0);
                    const missingHp = Math.max(0, getUnitMaxHp(recipient.unit) - currentHp);
                    const healAmount = Math.round(missingHp * (percent / 100));
                    if (healAmount > 0) {
                        applyHealToUnit(recipient.unit, healAmount);
                    }
                });
                return;
            }

            if (effectType === 'set_health') {
                const recipients = resolveRecipients(effect);
                const targetHp = Math.max(0, Number(effect?.amount) || 0);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    if (effect?.isHealingEffect && hasStatusMetadataFlag(targetState, 'ignoreHealing')) {
                        return;
                    }
                    recipient.unit.hp = Math.min(getUnitMaxHp(recipient.unit), targetHp);
                });
                return;
            }

            if (effectType === 'instant_kill') {
                const recipients = resolveRecipients(effect);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || isUnitImmortal(recipient.unit)) return;
                    recipient.unit.hp = 0;
                    recipient.unit.alive = false;
                    triggerTeamMemberDeathHooks({
                        match,
                        deadUsername: recipient.username,
                        deadSlot: recipient.slot,
                    });
                    triggerOwnerDeathHooks({
                        unit: recipient.unit,
                        match,
                        username: recipient.username,
                        slot: recipient.slot,
                    });
                });
                return;
            }

            if (effectType === 'execute_threshold') {
                const recipients = resolveRecipients(effect);
                const thresholdHp = Math.max(0, Number(effect?.thresholdHp ?? effect?.threshold) || 0);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit || recipient.unit.alive === false) return;
                    const hp = Math.max(0, Number(recipient.unit.hp) || 0);
                    if (hp <= thresholdHp && !isUnitImmortal(recipient.unit)) {
                        recipient.unit.hp = 0;
                        recipient.unit.alive = false;
                        triggerTeamMemberDeathHooks({
                            match,
                            deadUsername: recipient.username,
                            deadSlot: recipient.slot,
                        });
                        triggerOwnerDeathHooks({
                            unit: recipient.unit,
                            match,
                            username: recipient.username,
                            slot: recipient.slot,
                        });
                    }
                });
                return;
            }

            if (effectType === 'steal_chakra') {
                const recipients = resolveRecipients(effect);
                const amount = Math.max(0, Number(effect?.amount) || 1);
                recipients.forEach((recipient) => {
                    if (!recipient?.username || recipient.username === actingUsername) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const condition = effect?.condition;
                    if (condition && !doesEffectConditionMatch({
                        condition,
                        actorState,
                        targetState,
                        actorUnit,
                        actorUsername: actingUsername,
                        targetUnit: recipient.unit,
                        targetUsername: recipient.username,
                    })) return;
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount,
                    });
                    if (stealAmount <= 0) return;
                    match.chakraPools = match.chakraPools || {};
                    const targetPool = match.chakraPools[recipient.username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[actingUsername] || createEmptyChakraCost();
                    let stolen = 0;
                    for (let i = 0; i < stealAmount; i += 1) {
                        const available = chakraTypes.filter((type) => (Number(targetPool[type]) || 0) > 0);
                        if (!available.length) break;
                        const picked = available[Math.floor(Math.random() * available.length)];
                        targetPool[picked] = Math.max(0, (Number(targetPool[picked]) || 0) - 1);
                        sourcePool[picked] = (Number(sourcePool[picked]) || 0) + 1;
                        stolen += 1;
                    }
                    match.chakraPools[recipient.username] = targetPool;
                    match.chakraPools[actingUsername] = sourcePool;
                    noteChakraRemoved(match, { username: actingUsername, slot: actorSlot }, recipient.username, stolen, true);
                });
                return;
            }

            if (effectType === 'remove_chakra') {
                const recipients = resolveRecipients(effect);
                const amount = Math.max(0, Number(effect?.amount) || 1);
                const chakraType = typeof effect?.chakraType === 'string' ? effect.chakraType.trim().toLowerCase() : 'random';
                recipients.forEach((recipient) => {
                    if (!recipient?.username) return;
                    if (isUnitImmuneToChakraLoss(recipient.unit)) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const condition = effect?.condition;
                    if (condition && !doesEffectConditionMatch({
                        condition,
                        actorState,
                        targetState,
                        actorUnit,
                        actorUsername: actingUsername,
                        targetUnit: recipient.unit,
                        targetUsername: recipient.username,
                    })) return;
                    const lossAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: actingUsername, sourceSlot: actorSlot, amount,
                    });
                    if (lossAmount <= 0) return;
                    if (chakraType === 'random') {
                        removeRandomChakraFromMatch({ match, username: recipient.username, amount: lossAmount,
                            source: { username: actingUsername, slot: actorSlot } });
                    } else {
                        removeChakraFromMatch({ match, username: recipient.username, chakraType, amount: lossAmount,
                            source: { username: actingUsername, slot: actorSlot } });
                    }
                });
                return;
            }

            if (effectType === 'remove_status') {
                // A mark being moved must be removed from its old owner even when
                // targetCondition excludes that owner from the new cast's targets.
                const recipients = effect?.scope === 'all-enemy' && effect?.condition?.statusFromActor
                    ? (match.board?.[opponentUsername] || []).map((unit, slot) => ({
                        username: opponentUsername, slot, unit,
                    }))
                    : resolveRecipients(effect);
                const targetStatusId = effect?.statusId;
                const afflictionOnly = Boolean(effect?.metadata?.afflictionOnly);
                const harmfulOnly = Boolean(effect?.metadata?.harmfulOnly);
                recipients.forEach((recipient) => {
                    if (!recipient?.unit) return;
                    const targetState = ensureUnitStateShape(recipient.unit);
                    const condition = effect?.condition;
                    if (condition && !doesEffectConditionMatch({
                        condition,
                        actorState,
                        targetState,
                        actorUnit,
                        actorUsername: actingUsername,
                        targetUnit: recipient.unit,
                        targetUsername: recipient.username,
                    })) return;
                    if (Boolean(effect?.metadata?.deferUntilAfterDamage) && targetStatusId) {
                        deferredStatusRemovals.push({ recipient, targetStatusId,
                            sourceUsername: condition?.statusFromActor ? actingUsername : null,
                            sourceSlot: condition?.statusFromActor ? actorSlot : null });
                        return;
                    }
                    targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter((status) => {
                        if (!status) return false;
                        if (isPassiveStatus(status)) return true;
                        if (targetStatusId && status.id === targetStatusId &&
                            (!condition?.statusFromActor ||
                                (status.sourceUsername === actingUsername && status.sourceSlot === actorSlot))) return false;
                        if (afflictionOnly && (Boolean(status?.metadata?.afflictionDamage) || status?.metadata?.action)) {
                            if (!harmfulOnly || Boolean(status?.metadata?.harmful)) return false;
                        }
                        if (harmfulOnly && !afflictionOnly && !targetStatusId && Boolean(status?.metadata?.harmful)) return false;
                        return true;
                    });
                });
                return;
            }

            if (effectType === 'damage_per_dead_ally') {
                const amountPer = Math.max(0, Number(effect?.amountPerDeadAlly) || 0);
                const allies = match.board?.[actingUsername] || [];
                const deadCount = allies.reduce((sum, u) => sum + (u && u.alive === false ? 1 : 0), 0);
                const totalAmount = amountPer * deadCount;
                if (totalAmount > 0) {
                    const recipients = resolveRecipients(effect);
                    recipients.forEach((recipient) => {
                        if (!recipient?.unit || recipient.unit.alive === false) return;
                        queueDamage(recipient, totalAmount, effect);
                    });
                }
                return;
            }

            if (effectType === 'damage_per_lost_health_threshold') {
                const threshold = Math.max(1, Number(effect?.threshold) || 30);
                const amountPer = Math.max(0, Number(effect?.amountPerThreshold) || 0);
                const currentHp = Math.max(0, Number(actorUnit?.hp) || 0);
                const lostHp = Math.max(0, getUnitMaxHp(actorUnit) - currentHp);
                const steps = Math.floor(lostHp / threshold);
                const totalAmount = steps * amountPer;
                if (totalAmount > 0) {
                    const recipients = resolveRecipients(effect);
                    recipients.forEach((recipient) => {
                        if (!recipient?.unit || recipient.unit.alive === false) return;
                        queueDamage(recipient, totalAmount, effect);
                    });
                }
                return;
            }

            if (effectType === 'damage_stacking_consecutive') {
                const stackAmount = Math.max(0, Number(effect?.stackAmount) || 5);
                const consecutiveUses = Math.max(0, (Number(actorState?.skillUses?.[skill.id]) || 1) - 1);
                const totalAmount = stackAmount * consecutiveUses;
                if (totalAmount > 0) {
                    const recipients = resolveRecipients(effect);
                    recipients.forEach((recipient) => {
                        if (!recipient?.unit || recipient.unit.alive === false) return;
                        queueDamage(recipient, totalAmount, effect);
                    });
                }
                return;
            }
        });

        // An affliction-only skill still qualifies for bonuses described as extra
        // non-affliction damage. Queue that extra damage separately so it uses normal
        // defense and reduction rules instead of inheriting Affliction.
        afflictionDamageRecipients.forEach((recipient, recipientKey) => {
            if (skillCancelledByEvade) return;
            let extraDamage = 0;
            if (teamDefenseDamageBonus > 0 && hasDestructibleDefense() &&
                !teamDefenseBonusAppliedTo.has(recipientKey)) {
                extraDamage += teamDefenseDamageBonus;
                teamDefenseBonusAppliedTo.add(recipientKey);
            }
            if (missionAssignmentBonus > 0 && !missionAssignmentBonusApplied) {
                extraDamage += missionAssignmentBonus;
                missionAssignmentBonusApplied = true;
            }
            if (extraDamage <= 0) return;
            const remaining = crystalBallReductionRemainingByRecipient.has(recipientKey)
                ? crystalBallReductionRemainingByRecipient.get(recipientKey)
                : crystalBallSuppressionStatuses.reduce((sum, status) =>
                    sum + (crystalBallSuppressionToConsume.has(status.id) &&
                        status.sourceUsername === recipient.username
                        ? Math.max(0, Number(
                            status.metadata.firstHarmfulSkillAgainstSourceTeamNonAfflictionReductionFlat
                        ) || 0) : 0), 0);
            const reduction = Math.min(extraDamage, remaining);
            crystalBallReductionRemainingByRecipient.set(recipientKey, remaining - reduction);
            queueDamage(recipient, extraDamage - reduction,
                { type: 'damage', amount: extraDamage, metadata: { skillClasses: [] } });
        });

        pendingDamage.forEach((entry) => {
            if (!entry?.recipient?.unit || entry.recipient.unit.alive === false) return;
            const mitigationBudgetKey = `${entry.recipient.username || ''}:${
                Number.isInteger(entry.recipient.slot) ? entry.recipient.slot : ''
            }`;
                    const dealt = applyDamageToUnit(entry.recipient.unit, entry.amount, {
                        match,
                        sourceUsername: entry.sourceUsername || actingUsername,
                        sourceSlot: Number.isInteger(entry.sourceSlot) ? entry.sourceSlot : actorSlot,
                        sourceSkillId: entry.sourceSkillId || skill.id || null,
                        skillCastId: `${turnMarker}:${actorSlot}:${actorState.totalSkillUseCount || 0}`,
                        turnMarker,
                        damageDebugLabel: entry.damageDebugLabel || null,
                        targetUsername: entry.recipient.username,
                        targetSlot: entry.recipient.slot,
                        sourceBaseDamage: entry.sourceBaseDamage,
                        minimumHp: Math.max(0, Number(entry.minimumHp) || 0),
                        executeBelowHpThreshold: entry.executeBelowHpThreshold,
                        skillClasses: entry.skillClasses || skill.classes || [],
                        ignoreDamageReduction:
                            Boolean(entry.ignoreDamageReduction) || Boolean(entry.healthStealDamage),
                        ignoreDestructibleDefense: entry.ignoreDestructibleDefense,
                        skipDamageReflection: Boolean(skill?.ignoreDamageReflection),
                        unpierceableBudgetMap: turnUnpierceableBudgetByRecipient,
                        unpierceableBudgetKey: mitigationBudgetKey,
                        standardMitigationBudgetMap: turnStandardMitigationBudgetByRecipient,
                        standardMitigationBudgetKey: mitigationBudgetKey,
                        percentMitigationStateMap: turnPercentMitigationStateByRecipient,
                        percentMitigationStateKey: mitigationBudgetKey,
                    });
                    if (dealt > 0 && entry.healthStealDamage) {
                        applyDirectHpGainToUnit(actorUnit, dealt);
                    }
                    const onSuccess = entry?.onSuccessfulDamageApplyStatusToTarget;
                    if (dealt > 0 && onSuccess?.statusId) {
                        applyStatus({
                            targetState: ensureUnitStateShape(entry.recipient.unit),
                    statusId: onSuccess.statusId,
                    duration: onSuccess.duration,
                    sourceSkillId: skill.id || null,
                    sourceUsername: actingUsername,
                    sourceSlot: actorSlot,
                    metadata: onSuccess.metadata || {},
                    fresh: false,
                });
            }
            if (dealt > 0) {
                applyOnTeamMemberSuccessfulDamageBonuses({
                    match,
                    actingUsername,
                    targetUnit: entry.recipient.unit,
                    targetUsername: entry.recipient.username,
                    sourceSkillId: skill.id || null,
                    sourceSkillClasses: entry.skillClasses || skill.classes || [],
                    sourceSlot: actorSlot,
                });
            }
        });

        // Stacks like Naruto's Shadow Clones are used up once per damaging enemy skill that
        // reached their owner, after that skill's damage (so the lost stack still reduced it).
        const stackConsumersThisCast = new Set();
        pendingDamage.forEach((entry) => {
            const recipient = entry?.recipient;
            if (!recipient?.unit || !recipient.username || recipient.username === actingUsername) return;
            const recipientKey = `${recipient.username}:${recipient.slot}`;
            if (stackConsumersThisCast.has(recipientKey)) return;
            stackConsumersThisCast.add(recipientKey);
            consumeStacksOnEnemyDamagingSkill(recipient.unit);
        });

        deferredStatusRemovals.forEach(({ recipient, targetStatusId, sourceUsername, sourceSlot }) => {
            const targetState = ensureUnitStateShape(recipient.unit);
            targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter(
                (status) => isPassiveStatus(status) || status?.id !== targetStatusId ||
                    (sourceUsername && (status.sourceUsername !== sourceUsername || status.sourceSlot !== sourceSlot))
            );
            refreshDerivedStatusTooltips(targetState);
        });
        if (nextAttackStatuses.length > 0) {
            const consumed = new Set(nextAttackStatuses.map((status) => status.id));
            actorState.statuses = actorState.statuses.filter((status) => !consumed.has(status.id));
        }
        if (missionAssignmentStatuses.length > 0 || crystalBallSuppressionToConsume.size > 0) {
            const consumed = new Set([
                ...missionAssignmentStatuses.map((status) => status.id),
                ...crystalBallSuppressionToConsume,
            ]);
            actorState.statuses = actorState.statuses.filter((status) => !consumed.has(status.id));
        }

        const executeThresholdEffects = effects.filter((e) => e.type === 'execute_threshold');
        executeThresholdEffects.forEach((execEffect) => {
            const thresholdHp = Math.max(0, Number(execEffect?.thresholdHp ?? execEffect?.threshold) || 0);
            const recipients = resolveRecipients(execEffect);
            recipients.forEach((recipient) => {
                if (!recipient?.unit || recipient.unit.alive === false) return;
                const hp = Math.max(0, Number(recipient.unit.hp) || 0);
                if (hp <= thresholdHp && !isUnitImmortal(recipient.unit)) {
                    recipient.unit.hp = 0;
                    recipient.unit.alive = false;
                    triggerTeamMemberDeathHooks({
                        match,
                        deadUsername: recipient.username,
                        deadSlot: recipient.slot,
                    });
                    triggerOwnerDeathHooks({
                        unit: recipient.unit,
                        match,
                        username: recipient.username,
                        slot: recipient.slot,
                    });
                }
            });
        });
        if (skill?.id) {
            actorState.statuses = (Array.isArray(actorState.statuses) ? actorState.statuses : []).filter(
                (existingStatus) => {
                    const removeSkillIds = existingStatus?.metadata?.removeSelfOnSkillUseSkillIds;
                    if (Array.isArray(removeSkillIds) && removeSkillIds.includes(skill.id)) {
                        return false;
                    }
                    // endsAfterOwnerUsesSkill: ends once its holder has used any skill, after that
                    // skill lands (so a cost increase or damage penalty still applies to it).
                    if (existingStatus?.metadata?.endsAfterOwnerUsesSkill &&
                        (Number(existingStatus?.remainingTurns) || 0) > 0) {
                        return false;
                    }
                    return true;
                }
            );
        }

        const cooldownTurns = Math.max(0, Number(skill.cooldown) || 0);
        if (cooldownSkillId && cooldownTurns > 0) {
            actorState.cooldowns[cooldownSkillId] = Math.max(
                getSkillCooldownRemaining(actorState, cooldownSkillId),
                cooldownTurns + 1
            );
            actorState._cooldownsStartedThisTurn = actorState._cooldownsStartedThisTurn || {};
            actorState._cooldownsStartedThisTurn[cooldownSkillId] = true;
        }
        const selfSkillCooldownIncrease = getSkillSpecificCooldownIncrease(actorState, cooldownSkillId);
        if (selfSkillCooldownIncrease > 0 && cooldownSkillId) {
            actorState.cooldowns = actorState.cooldowns || {};
            actorState.cooldowns[cooldownSkillId] =
                Math.max(0, Number(actorState.cooldowns[cooldownSkillId]) || 0) + selfSkillCooldownIncrease;
            actorState._cooldownsStartedThisTurn = actorState._cooldownsStartedThisTurn || {};
            actorState._cooldownsStartedThisTurn[cooldownSkillId] = true;
        }
        const usedSkillPenalty = getTeamStatusMetadataMax({
            match,
            username: opponentUsername,
            metadataKey: 'usedSkillCooldownPenalty',
        });
        if (usedSkillPenalty > 0 && cooldownSkillId) {
            actorState.cooldowns = actorState.cooldowns || {};
            actorState.cooldowns[cooldownSkillId] =
                Math.max(0, Number(actorState.cooldowns[cooldownSkillId]) || 0) + usedSkillPenalty;
            actorState._cooldownsStartedThisTurn = actorState._cooldownsStartedThisTurn || {};
            actorState._cooldownsStartedThisTurn[cooldownSkillId] = true;
            // Credited to the enemy unit holding the strongest penalty.
            const holderSlot = (match.board?.[opponentUsername] || []).findIndex((unit) => unit && unit.alive !== false &&
                ensureUnitStateShape(unit).statuses.some((status) => isStatusActiveForMetadata(status, unit) &&
                    Number(status?.metadata?.usedSkillCooldownPenalty) === usedSkillPenalty));
            if (holderSlot >= 0) {
                fireSuccessEvent(match, 'cooldownIncreased', { actorUsername: opponentUsername, actorSlot: holderSlot, amount: usedSkillPenalty });
            }
        }
        // "Any skill this character uses gets +N cooldown" (usedSkillCooldownIncrease), from statuses on
        // the user, such as an enemy's trap. Each status adds its own amount, credited to whoever placed it.
        if (cooldownSkillId) {
            (Array.isArray(actorState.statuses) ? actorState.statuses : []).forEach((status) => {
                const increase = Math.max(0, Math.round(Number(status?.metadata?.usedSkillCooldownIncrease) || 0));
                if (!increase || !isStatusActiveForMetadata(status, actorUnit)) return;
                actorState.cooldowns = actorState.cooldowns || {};
                actorState.cooldowns[cooldownSkillId] =
                    Math.max(0, Number(actorState.cooldowns[cooldownSkillId]) || 0) + increase;
                actorState._cooldownsStartedThisTurn = actorState._cooldownsStartedThisTurn || {};
                actorState._cooldownsStartedThisTurn[cooldownSkillId] = true;
                if (status.sourceUsername && status.sourceUsername !== actingUsername) {
                    fireSuccessEvent(match, 'cooldownIncreased', { actorUsername: status.sourceUsername, actorSlot: status.sourceSlot, amount: increase });
                }
            });
        }
        const harmfulSkillPenalty = getTeamStatusMetadataMax({
            match,
            username: opponentUsername,
            metadataKey: 'harmfulSkillCooldownPenalty',
        });
        if (harmfulSkillPenalty > 0 && skillHasHarmfulEffects(skill)) {
            const cooldowns = actorState.cooldowns || {};
            Object.keys(cooldowns).forEach((skillId) => {
                cooldowns[skillId] = Math.max(0, Number(cooldowns[skillId]) || 0) + harmfulSkillPenalty;
            });
            actorState.cooldowns = cooldowns;
        }
        if (cooldownSkillId) {
            const nextSkillCooldownAdjustment = getCastStartNextUsedSkillCooldownAdjustment(castStartStatuses);
            if (nextSkillCooldownAdjustment.amount !== 0) {
                actorState.cooldowns = actorState.cooldowns || {};
                const adjustedCooldown = Math.max(
                    0,
                    (Number(actorState.cooldowns[cooldownSkillId]) || 0) + nextSkillCooldownAdjustment.amount
                );
                if (adjustedCooldown <= 0) {
                    delete actorState.cooldowns[cooldownSkillId];
                } else {
                    actorState.cooldowns[cooldownSkillId] = adjustedCooldown;
                }
                nextSkillCooldownAdjustment.statusIdsToConsume.forEach((statusId) => {
                    consumeStatus(actorState, statusId);
                });
            }
        }
        // A rule reset this skill's cooldown while it resolved: the reset wins over the cooldown just set.
        const skillInUse = activeResolution?.skillInUse;
        if (skillInUse && skillInUse.state === actorState && skillInUse.clearAfter && cooldownSkillId && actorState.cooldowns) {
            delete actorState.cooldowns[cooldownSkillId];
        }
        if (activeResolution) activeResolution.skillInUse = null;
        const actorCharacter = Number.isInteger(actorUnit?.rosterIndex)
            ? characters?.[actorUnit.rosterIndex]
            : null;
        const activeStatuses = Array.isArray(actorState.statuses) ? actorState.statuses : [];
        activeStatuses.forEach((status) => {
            if (!status || (Number(status?.remainingTurns) || 0) <= 0) return;
            const metadata = status?.metadata || {};
            const autoCastSkillId =
                typeof metadata?.autoCastSkillId === 'string' ? metadata.autoCastSkillId.trim() : '';
            if (!autoCastSkillId) return;
            if (!Boolean(metadata?.autoCastOnApply)) return;
            if (metadata?._autoCastOnApplyTriggeredTurnMarker === turnMarker) return;
            const autoSkillIndex = Array.isArray(actorCharacter?.skills)
                ? actorCharacter.skills.findIndex((entry) => entry?.id === autoCastSkillId)
                : -1;
            if (autoSkillIndex < 0) return;
            metadata._autoCastOnApplyTriggeredTurnMarker = turnMarker;
            status.metadata = metadata;
            const autoCastTarget =
                typeof metadata?.autoCastTarget === 'string'
                    ? metadata.autoCastTarget.trim().toLowerCase()
                    : 'all-enemy';
            let targetSelection = [];
            if (autoCastTarget === 'self') {
                targetSelection = [{ username: actingUsername, slot: actorSlot }];
            }
            queuedActions.push({
                actorSlot,
                skillIndex: autoSkillIndex,
                targetSelection,
                isAutoCast: true,
            });
        });
    }
    flushTowerAction();

    (match.players || []).forEach((player) => {
        const units = match.board?.[player.username] || [];
        player.aliveCount = units.reduce((sum, unit) => sum + (unit?.alive === false ? 0 : 1), 0);
    });
};

const tickStatusesForTurnEnd = (args = {}) =>
    runWithActiveResolution(args?.match, () => tickStatusesAtTurnEnd(args));

const tickStatusesAtTurnEnd = ({ match, endingUsername }) => {
    // Character Rules: "when a turn ends", before statuses count down (as ongoing effects tick).
    if (match?.board) ruleRunner().fireBoard({ match, event: 'turnEnds', info: { endingUsername } });
    if (!match || !endingUsername) return;
    syncLinkedStatuses(match);
    const players = Array.isArray(match.players) ? match.players : [];
    const turnMitigation = turnMitigationByMatch.get(match) || createTurnMitigation();
    turnMitigationByMatch.set(match, turnMitigation);
    const turnEndUnpierceableBudgetByRecipient = turnMitigation.unpierceable;
    const turnEndStandardMitigationBudgetByRecipient = turnMitigation.standard;
    const turnEndPercentMitigationStateByRecipient = new Map();
    const triggerSuperMultiSizeBurst = ({ status, actorState, sourceUsername, sourceSlot }) => {
        const burstStatusId =
            typeof status?.metadata?.superMultiSizeBurstStatusId === 'string'
                ? status.metadata.superMultiSizeBurstStatusId
                : '';
        if (!burstStatusId) return;
        const stunDuration = Math.max(0, Number(status?.metadata?.superMultiSizeBurstStunDuration) || 1);
        const defenseStatus = (Array.isArray(actorState?.statuses) ? actorState.statuses : []).find(
            (entry) => entry?.id === burstStatusId && (Number(entry?.remainingTurns) || 0) > 0
        );
        const burstDamage = Math.max(0, Number(defenseStatus?.metadata?.destructibleDefensePoints) || 0);
        if (burstDamage <= 0) return;

        const opponent = players.find((p) => p?.username && p.username !== sourceUsername);
        const opponentUsername = opponent?.username;
        const enemyUnits = Array.isArray(match.board?.[opponentUsername]) ? match.board[opponentUsername] : [];
        enemyUnits.forEach((enemyUnit, enemySlot) => {
            if (!enemyUnit || enemyUnit.alive === false) return;
            const mitigationBudgetKey = `${opponentUsername || ''}:${
                Number.isInteger(enemySlot) ? enemySlot : ''
            }`;
            applyDamageToUnit(enemyUnit, burstDamage, {
                match,
                sourceUsername,
                sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                targetUsername: opponentUsername,
                unpierceableBudgetMap: turnEndUnpierceableBudgetByRecipient,
                unpierceableBudgetKey: mitigationBudgetKey,
                standardMitigationBudgetMap: turnEndStandardMitigationBudgetByRecipient,
                standardMitigationBudgetKey: mitigationBudgetKey,
                percentMitigationStateMap: turnEndPercentMitigationStateByRecipient,
                percentMitigationStateKey: mitigationBudgetKey,
            });
            applyStatus({
                targetState: ensureUnitStateShape(enemyUnit),
                statusId: 'stunned',
                duration: stunDuration,
                sourceSkillId: status?.sourceSkillId || null,
                sourceUsername: sourceUsername || null,
                sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
                metadata: {
                    harmful: true,
                    cannotUseSkills: true,
                    tooltipText: 'This character is stunned.',
                },
                fresh: false,
            });
        });
    };
    players.forEach((player) => {
        const username = player?.username;
        if (!username) return;
        const units = match.board?.[username] || [];
    units.forEach((unit, unitSlot) => {
        const actorState = ensureUnitStateShape(unit);
        const endedOngoingStatuses = new Set();
        const pendingExpireStatuses = [];
        const earlyEndedStatusesWithEffects = [];
        const interruptedRuleStatuses = [];
        actorState.statuses.forEach((status) => {
                if (!status || (status.remainingTurns || 0) <= 0) return;
                if (status.fresh && !Boolean(status?.metadata?.triggerOnApply)) return;
                const ongoingClass =
                    typeof status?.metadata?.ongoingClass === 'string'
                        ? status.metadata.ongoingClass.trim().toLowerCase()
                        : '';
                const sourceUnit =
                    status?.sourceUsername && Number.isInteger(status?.sourceSlot)
                        ? match.board?.[status.sourceUsername]?.[Number(status.sourceSlot)] || null
                        : null;
                const sourceState = sourceUnit ? ensureUnitStateShape(sourceUnit) : null;
                const sourceDead =
                    Boolean(status?.sourceUsername) &&
                    Number.isInteger(status?.sourceSlot) &&
                    (!sourceUnit || sourceUnit.alive === false);
                const controlSkillClasses = Array.isArray(status?.metadata?.controlSkillClasses)
                    ? status.metadata.controlSkillClasses : null;
                const sourceStunned = sourceState
                    ? Boolean(getStatusMetadataTotals(sourceState).cannotUseSkills) ||
                        (Boolean(status?.metadata?.endsOnAnySourceStun) && isUnitStunned(sourceState, sourceUnit)) ||
                        // A control skill also ends on a partial stun that would stop its user using it.
                        (ongoingClass === 'control' && controlSkillClasses !== null && isUnitStunnedForSkill(sourceState, {
                            classes: controlSkillClasses,
                            harmful: status?.metadata?.controlSkillHarmful !== false,
                        }))
                    : false;
                // exactSelfDamage on a status a character put on themself: its damage each turn is
                // exactly its amount, without the character's own damage bonuses or penalties.
                const bonusState = status?.metadata?.exactSelfDamage && sourceUnit === unit ? null : sourceState;
                const sourceDamageBonusFlat = bonusState
                    ? Number(getStatusMetadataTotals(bonusState).damageBonusFlat) || 0
                    : 0;
                const sourceDamageDebuffFlat = bonusState
                    ? Number(getStatusMetadataTotals(bonusState).damageDebuffFlat) || 0
                    : 0;
                const sourceNonAfflictionDamageBonusFlat = bonusState
                    ? Number(getStatusMetadataTotals(bonusState).nonAfflictionDamageBonusFlat) || 0
                    : 0;
                const sourceNonAfflictionDamageDebuffFlat = bonusState
                    ? Number(getStatusMetadataTotals(bonusState).nonAfflictionDamageDebuffFlat) || 0
                    : 0;
                const targetInvulnerable = isUnitInvulnerable(unit);
                if (
                    (ongoingClass === 'control' || ongoingClass === 'action' || Boolean(status?.metadata?.removeOnSourceDeath) || Boolean(status?.metadata?.endsOnSourceDeath)) &&
                    sourceDead &&
                    status?.id
                ) {
                    endedOngoingStatuses.add(status.id);
                    return;
                }
                const ignoreOngoingSourceStun = Boolean(status?.metadata?.ignoreOngoingSourceStun);
                const brokenByInvulnerability = targetInvulnerable &&
                    !Boolean(status?.metadata?.controlIgnoresOwnerInvulnerability);
                if (ongoingClass === 'control' &&
                    ((sourceStunned && !ignoreOngoingSourceStun) || brokenByInvulnerability)) {
                    if (status?.id) {
                        endedOngoingStatuses.add(status.id);
                        if (status?.metadata?.expireEffectsOnEarlyEnd) {
                            earlyEndedStatusesWithEffects.push(status);
                        }
                        if (hasRules(status)) interruptedRuleStatuses.push(status);
                    }
                    return;
                }
                // Effects of instant skills keep going after their user dies; only control and action
                // skills, and effects that say so (removeOnSourceDeath), end with the user (above).
                const triggerAnchor =
                    status?.metadata?.turnEndTrigger === 'source_turn' ? 'source_turn' : 'owner_turn';
                const shouldTrigger =
                    triggerAnchor === 'source_turn'
                        ? status?.sourceUsername === endingUsername
                        : username === endingUsername;
                if (!shouldTrigger) return;
                // "Allies who have any destructible defense heal 5 each turn": nothing this turn without it.
                if (status?.metadata?.activeOnlyWhileOwnerHasDestructibleDefense && !(sumDestructibleDefense(unit) > 0)) return;
                const growPerTurn = Array.isArray(status?.metadata?.growPerTurn)
                    ? status.metadata.growPerTurn
                    : [];
                if (growPerTurn.length > 0 && status?.metadata && typeof status.metadata === 'object') {
                    growPerTurn.forEach((entry) => {
                        const key = typeof entry?.key === 'string' ? entry.key : '';
                        const amount = Number(entry?.amount) || 0;
                        if (!key || !amount) return;
                        const current = Number(status.metadata[key]) || 0;
                        let next = current + amount;
                        if (Number.isFinite(Number(entry?.max))) {
                            next = amount > 0 ? Math.min(next, Number(entry.max)) : Math.max(next, Number(entry.max));
                        }
                        status.metadata[key] = next;
                    });
                }
                const turnEndApplyStatusToSelf = status?.metadata?.turnEndApplyStatusToSelf;
                if (
                    turnEndApplyStatusToSelf &&
                    typeof turnEndApplyStatusToSelf === 'object' &&
                    (!turnEndApplyStatusToSelf.once || !status.metadata._turnEndApplyStatusToSelfUsed)
                ) {
                    let renewalMetadata = turnEndApplyStatusToSelf.metadata || {};
                    const scale = renewalMetadata.scaleFromSourceStatusMetadata;
                    if (scale?.statusId && scale?.metadataKey && Array.isArray(scale.targetKeys)) {
                        const sourceStatus = actorState.statuses.find((entry) =>
                            entry?.id === scale.statusId && (Number(entry?.remainingTurns) || 0) > 0
                        );
                        const bonus = Math.max(0, Number(sourceStatus?.metadata?.[scale.metadataKey]) || 0) *
                            (Number(scale.multiplier) || 0);
                        renewalMetadata = { ...renewalMetadata };
                        scale.targetKeys.forEach((key) => {
                            if (typeof key !== 'string' || !key) return;
                            renewalMetadata[key] = (scale.addToTargetKeys
                                ? Math.max(0, Number(renewalMetadata[key]) || 0) : 0) + bonus;
                        });
                    }
                    applyStatus({
                        targetState: actorState,
                        statusId: turnEndApplyStatusToSelf.statusId,
                        duration: turnEndApplyStatusToSelf.duration,
                        sourceSkillId: status?.sourceSkillId || null,
                        sourceUsername: status?.sourceUsername || null,
                        sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                        metadata: renewalMetadata,
                        fresh: Boolean(turnEndApplyStatusToSelf.fresh),
                    });
                    if (turnEndApplyStatusToSelf.once) {
                        status.metadata._turnEndApplyStatusToSelfUsed = true;
                    }
                }
                const turnEndApplyStatusToEnemies = Array.isArray(status?.metadata?.turnEndApplyStatusToEnemies)
                    ? status.metadata.turnEndApplyStatusToEnemies
                    : [];
                if (turnEndApplyStatusToEnemies.length > 0) {
                    const opponent = players.find((p) => p?.username && p.username !== username);
                    const opponentUsername = opponent?.username;
                    const enemyUnits = Array.isArray(match.board?.[opponentUsername])
                        ? match.board[opponentUsername]
                        : [];
                    enemyUnits.forEach((enemyUnit, enemySlot) => {
                        if (!enemyUnit || enemyUnit.alive === false) return;
                        const enemyState = ensureUnitStateShape(enemyUnit);
                        turnEndApplyStatusToEnemies.forEach((entry) => {
                            if (!entry || !entry.statusId) return;
                            applyStatus({
                                targetState: enemyState,
                                statusId: entry.statusId,
                                duration: entry.duration,
                                sourceSkillId: status?.sourceSkillId || null,
                                sourceUsername: status?.sourceUsername || null,
                                sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                                metadata: entry.metadata || {},
                                fresh: Boolean(entry.fresh),
                            });
                        });
                    });
                }
                const turnEndApplyStatusesToRandomEnemy = Array.isArray(
                    status?.metadata?.turnEndApplyStatusesToRandomEnemy
                )
                    ? status.metadata.turnEndApplyStatusesToRandomEnemy.filter(
                          (entry) => entry && typeof entry === 'object' && entry.statusId
                      )
                    : [];
                const turnEndApplyStatusToRandomEnemy =
                    turnEndApplyStatusesToRandomEnemy.length > 0
                        ? null
                        : status?.metadata?.turnEndApplyStatusToRandomEnemy;
                if (turnEndApplyStatusesToRandomEnemy.length > 0 || turnEndApplyStatusToRandomEnemy?.statusId) {
                    const opponent = players.find((p) => p?.username && p.username !== username);
                    const opponentUsername = opponent?.username;
                    const enemyUnits = Array.isArray(match.board?.[opponentUsername])
                        ? match.board[opponentUsername]
                        : [];
                    const aliveEnemyEntries = enemyUnits
                        .map((enemyUnit, enemySlot) => ({ enemyUnit, enemySlot }))
                        .filter((entry) => entry?.enemyUnit && entry.enemyUnit.alive !== false);
                    if (aliveEnemyEntries.length > 0) {
                        const trackingMetadataKey =
                            typeof turnEndApplyStatusToRandomEnemy?.trackingMetadataKey === 'string' &&
                            turnEndApplyStatusToRandomEnemy.trackingMetadataKey
                                ? turnEndApplyStatusToRandomEnemy.trackingMetadataKey
                                : turnEndApplyStatusesToRandomEnemy.find(
                                      (entry) =>
                                          typeof entry?.trackingMetadataKey === 'string' &&
                                          entry.trackingMetadataKey
                                  )?.trackingMetadataKey || '_lastRandomStatusEnemyKey';
                        const lastKey =
                            typeof status?.metadata?.[trackingMetadataKey] === 'string'
                                ? status.metadata[trackingMetadataKey]
                                : '';
                        const targetStrategy =
                            typeof turnEndApplyStatusToRandomEnemy?.targetStrategy === 'string' &&
                            turnEndApplyStatusToRandomEnemy.targetStrategy
                                ? turnEndApplyStatusToRandomEnemy.targetStrategy
                                : turnEndApplyStatusesToRandomEnemy.find(
                                      (entry) => typeof entry?.targetStrategy === 'string' && entry.targetStrategy
                                  )?.targetStrategy || '';
                        const mustChangeTarget =
                            Boolean(turnEndApplyStatusToRandomEnemy?.mustChangeTarget) ||
                            turnEndApplyStatusesToRandomEnemy.some((entry) => Boolean(entry?.mustChangeTarget));
                        const picked = pickTrackedEnemyEntry({
                            aliveEnemyEntries,
                            opponentUsername,
                            strategy: targetStrategy,
                            previousKey: lastKey,
                            mustChangeTarget,
                        });
                        if (picked?.enemyUnit) {
                            if (status?.metadata && typeof status.metadata === 'object') {
                                status.metadata[trackingMetadataKey] =
                                    `${opponentUsername}:${picked.enemySlot}`;
                            }
                            const pickedState = ensureUnitStateShape(picked.enemyUnit);
                            const entries =
                                turnEndApplyStatusesToRandomEnemy.length > 0
                                    ? turnEndApplyStatusesToRandomEnemy
                                    : [turnEndApplyStatusToRandomEnemy];
                            entries.forEach((entry) => {
                                if (
                                    !doesEffectConditionMatch({
                                        condition: entry?.condition,
                                        actorState,
                                        targetState: pickedState,
                                        actorUnit: unit,
                                        targetUnit: picked.enemyUnit,
                                        actorUsername: username,
                                        targetUsername: opponentUsername,
                                    })
                                ) {
                                    return;
                                }
                                applyStatus({
                                    targetState: pickedState,
                                    statusId: entry.statusId,
                                    duration: entry.duration,
                                    sourceSkillId: status?.sourceSkillId || null,
                                    sourceUsername: status?.sourceUsername || null,
                                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                                    metadata: entry.metadata || {},
                                    fresh: Boolean(entry.fresh),
                                });
                            });
                        }
                    }
                }
                const turnEndEffectsToRandomEnemy = Array.isArray(status?.metadata?.turnEndEffectsToRandomEnemy)
                    ? status.metadata.turnEndEffectsToRandomEnemy.filter(
                          (entry) =>
                              entry &&
                              typeof entry === 'object' &&
                              Array.isArray(entry.effects) &&
                              entry.effects.length > 0
                      )
                    : [];
                const turnEndEffectToRandomEnemy =
                    turnEndEffectsToRandomEnemy.length > 0
                        ? null
                        : status?.metadata?.turnEndEffectToRandomEnemy;
                if (turnEndEffectsToRandomEnemy.length > 0 || Array.isArray(turnEndEffectToRandomEnemy?.effects)) {
                    const opponent = players.find((p) => p?.username && p.username !== username);
                    const opponentUsername = opponent?.username;
                    const enemyUnits = Array.isArray(match.board?.[opponentUsername])
                        ? match.board[opponentUsername]
                        : [];
                    const aliveEnemyEntries = enemyUnits
                        .map((enemyUnit, enemySlot) => ({ enemyUnit, enemySlot }))
                        .filter((entry) => entry?.enemyUnit && entry.enemyUnit.alive !== false);
                    if (aliveEnemyEntries.length > 0) {
                        const trackingMetadataKey =
                            typeof turnEndEffectToRandomEnemy?.trackingMetadataKey === 'string' &&
                            turnEndEffectToRandomEnemy.trackingMetadataKey
                                ? turnEndEffectToRandomEnemy.trackingMetadataKey
                                : turnEndEffectsToRandomEnemy.find(
                                      (entry) =>
                                          typeof entry?.trackingMetadataKey === 'string' &&
                                          entry.trackingMetadataKey
                                  )?.trackingMetadataKey || '_lastRandomStatusEnemyKey';
                        const lastKey =
                            typeof status?.metadata?.[trackingMetadataKey] === 'string'
                                ? status.metadata[trackingMetadataKey]
                                : '';
                        const targetStrategy =
                            typeof turnEndEffectToRandomEnemy?.targetStrategy === 'string' &&
                            turnEndEffectToRandomEnemy.targetStrategy
                                ? turnEndEffectToRandomEnemy.targetStrategy
                                : turnEndEffectsToRandomEnemy.find(
                                      (entry) => typeof entry?.targetStrategy === 'string' && entry.targetStrategy
                                  )?.targetStrategy || '';
                        const mustChangeTarget =
                            Boolean(turnEndEffectToRandomEnemy?.mustChangeTarget) ||
                            turnEndEffectsToRandomEnemy.some((entry) => Boolean(entry?.mustChangeTarget));
                        const picked = pickTrackedEnemyEntry({
                            aliveEnemyEntries,
                            opponentUsername,
                            strategy: targetStrategy,
                            previousKey: lastKey,
                            mustChangeTarget,
                        });
                        if (picked?.enemyUnit) {
                            if (status?.metadata && typeof status.metadata === 'object') {
                                status.metadata[trackingMetadataKey] =
                                    `${opponentUsername}:${picked.enemySlot}`;
                            }
                            const entries =
                                turnEndEffectsToRandomEnemy.length > 0
                                    ? turnEndEffectsToRandomEnemy
                                    : [turnEndEffectToRandomEnemy];
                            entries.forEach((entry) => {
                                const pickedState = ensureUnitStateShape(picked.enemyUnit);
                                if (
                                    !doesEffectConditionMatch({
                                        condition: entry?.condition,
                                        actorState,
                                        targetState: pickedState,
                                        actorUnit: unit,
                                        targetUnit: picked.enemyUnit,
                                        actorUsername: username,
                                        targetUsername: opponentUsername,
                                    })
                                ) {
                                    return;
                                }
                                applyTriggeredEffectsToRecipients({
                                    effects: entry.effects,
                                    match,
                                    status,
                                    recipients: [
                                        {
                                            unit: picked.enemyUnit,
                                            slot: picked.enemySlot,
                                            username: opponentUsername,
                                        },
                                    ],
                                });
                            });
                        }
                    }
                }
                if (Boolean(status?.metadata?.removeEnemyAfflictionStatusesOnTurnEnd)) {
                    cleanseEnemyAfflictionStatuses(
                        unit,
                        username,
                        status?.metadata?.removeEnemyAfflictionStatusesOnTurnEndCount
                    );
                }
                if (ongoingClass === 'action' && ((sourceStunned && !ignoreOngoingSourceStun) || targetInvulnerable)) return;
                const baseTurnEndDamage = Math.max(0, Number(status?.metadata?.turnEndDamage) || 0);
                let turnEndDamage = baseTurnEndDamage;
                const turnEndSkillClasses = Array.isArray(status?.metadata?.turnEndSkillClasses)
                    ? status.metadata.turnEndSkillClasses : [];
                const turnEndIsAffliction = Boolean(status?.metadata?.afflictionDamage);
                const ignoreSourceNonAfflictionDamageBonus = Boolean(
                    status?.metadata?.ignoreSourceNonAfflictionDamageBonus
                );
                if (baseTurnEndDamage > 0) {
                    const sourceSkillSpecificBonus = bonusState
                        ? getSkillSpecificDamageBonus(bonusState, status?.sourceSkillId || null)
                        : 0;
                    turnEndDamage = Math.max(
                        0,
                        baseTurnEndDamage +
                            sourceDamageBonusFlat -
                            sourceDamageDebuffFlat +
                            sourceSkillSpecificBonus +
                            (turnEndIsAffliction || ignoreSourceNonAfflictionDamageBonus
                                ? 0
                                : sourceNonAfflictionDamageBonusFlat - sourceNonAfflictionDamageDebuffFlat)
                    );
                }
                const sourceOutgoingCap = sourceState ? getOutgoingDamageCap(sourceState, sourceUnit) : null;
                if (sourceOutgoingCap !== null) {
                    turnEndDamage = Math.min(turnEndDamage, sourceOutgoingCap);
                }
                if (turnEndSkillClasses.length > 0 && isUnitInvulnerableForSkill(unit, turnEndSkillClasses, { afflictionDamage: turnEndIsAffliction })) {
                    turnEndDamage = 0;
                }
                if (Boolean(status?.metadata?.turnEndDamageRequiresNoTeamChakra) &&
                    Object.values(match.chakraPools?.[username] || {})
                        .some((amount) => (Number(amount) || 0) > 0)) {
                    turnEndDamage = 0;
                }
                if (turnEndDamage > 0) {
                    const affliction = turnEndIsAffliction;
                    const mitigationBudgetKey = `${username || ''}:${Number.isInteger(unitSlot) ? unitSlot : ''}`;
                    const dealt = applyDamageToUnit(unit, turnEndDamage, {
                        match,
                        sourceSkillId: status?.sourceSkillId || null,
                        sourceUsername: status?.sourceUsername || null,
                        sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                        targetUsername: username,
                        afflictionDamage: affliction,
                        skillClasses: turnEndSkillClasses,
                        damageDebugReason: 'turn end',
                        ignoreDamageReduction:
                            affliction || Boolean(status?.metadata?.ignoreTargetDamageReduction),
                        ignoreDestructibleDefense:
                            affliction || Boolean(status?.metadata?.ignoreTargetDestructibleDefense),
                        unpierceableBudgetMap: turnEndUnpierceableBudgetByRecipient,
                        unpierceableBudgetKey: mitigationBudgetKey,
                        standardMitigationBudgetMap: turnEndStandardMitigationBudgetByRecipient,
                        standardMitigationBudgetKey: mitigationBudgetKey,
                        percentMitigationStateMap: turnEndPercentMitigationStateByRecipient,
                        percentMitigationStateKey: mitigationBudgetKey,
                    });
                    const onSuccessTurnEndApplyStatusToSelf =
                        status?.metadata?.onSuccessfulTurnEndDamageApplyStatusToSelf;
                    if (dealt > 0 && onSuccessTurnEndApplyStatusToSelf?.statusId) {
                        applyStatus({
                            targetState: actorState,
                            statusId: onSuccessTurnEndApplyStatusToSelf.statusId,
                            duration: onSuccessTurnEndApplyStatusToSelf.duration,
                            sourceSkillId: status?.sourceSkillId || null,
                            sourceUsername: status?.sourceUsername || null,
                            sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                            metadata: onSuccessTurnEndApplyStatusToSelf.metadata || {},
                            fresh: false,
                        });
                    }
                }
                if (Boolean(status?.metadata?.turnEndDestroyDestructibleDefense)) {
                    destroyAllDestructibleDefenseOnUnit(unit, Infinity, {
                        byEnemy: Boolean(status?.sourceUsername) && status.sourceUsername !== username,
                    });
                }

                const baseTurnEndRandomEnemyDamage = Math.max(
                    0,
                    Number(status?.metadata?.turnEndRandomEnemyDamage) || 0
                );
                const randomEnemyIsAffliction = hasSkillClass(
                    status?.metadata?.turnEndRandomEnemySkillClasses || [],
                    'affliction'
                );
                const adjustedRandomEnemyDamage =
                    baseTurnEndRandomEnemyDamage > 0
                        ? Math.max(
                              0,
                              baseTurnEndRandomEnemyDamage +
                                  sourceDamageBonusFlat -
                                  sourceDamageDebuffFlat +
                                  (randomEnemyIsAffliction ||
                                  Boolean(status?.metadata?.ignoreSourceNonAfflictionDamageBonus)
                                      ? 0
                                      : sourceNonAfflictionDamageBonusFlat - sourceNonAfflictionDamageDebuffFlat)
                          )
                        : 0;
                const cappedRandomEnemyDamage =
                    sourceState && getOutgoingDamageCap(sourceState, sourceUnit) !== null
                        ? Math.min(adjustedRandomEnemyDamage, getOutgoingDamageCap(sourceState, sourceUnit))
                        : adjustedRandomEnemyDamage;
                if (cappedRandomEnemyDamage > 0) {
                    const opponent = players.find((p) => p?.username && p.username !== username);
                    const opponentUsername = opponent?.username;
                    const enemyUnits = Array.isArray(match.board?.[opponentUsername])
                        ? match.board[opponentUsername]
                        : [];
                    const aliveEnemyEntries = enemyUnits
                        .map((enemyUnit, enemySlot) => ({ enemyUnit, enemySlot }))
                        .filter((entry) => entry?.enemyUnit && entry.enemyUnit.alive !== false);
                    if (aliveEnemyEntries.length > 0) {
                        const preferredStatusId =
                            typeof status?.metadata?.preferEnemyWithStatusId === 'string'
                                ? status.metadata.preferEnemyWithStatusId
                                : '';
                        const preferredEntries = preferredStatusId
                            ? aliveEnemyEntries.filter((entry) =>
                                  hasStatus(ensureUnitStateShape(entry.enemyUnit), preferredStatusId)
                              )
                            : [];
                        let pool = preferredEntries.length > 0 ? preferredEntries : aliveEnemyEntries;
                        if (Boolean(status?.metadata?.turnEndRandomEnemyMustChangeTarget)) {
                            const lastKey =
                                typeof status?.metadata?._lastRandomEnemyKey === 'string'
                                    ? status.metadata._lastRandomEnemyKey
                                    : '';
                            if (lastKey && pool.length > 1) {
                                const filtered = pool.filter(
                                    (entry) => `${opponentUsername}:${entry.enemySlot}` !== lastKey
                                );
                                if (filtered.length > 0) {
                                    pool = filtered;
                                }
                            }
                        }
                        const picked = pool[Math.floor(Math.random() * pool.length)];
                        if (picked?.enemyUnit) {
                            if (status?.metadata && typeof status.metadata === 'object') {
                                status.metadata._lastRandomEnemyKey = `${opponentUsername}:${picked.enemySlot}`;
                            }
                            const mitigationBudgetKey = `${opponentUsername || ''}:${
                                Number.isInteger(picked?.enemySlot) ? picked.enemySlot : ''
                            }`;
                            applyDamageToUnit(picked.enemyUnit, cappedRandomEnemyDamage, {
                                match,
                                sourceSkillId: status?.sourceSkillId || null,
                                sourceUsername: username,
                                sourceSlot: unitSlot,
                                targetUsername: opponentUsername,
                                afflictionDamage: randomEnemyIsAffliction,
                                skillClasses: status?.metadata?.turnEndRandomEnemySkillClasses || [],
                                damageDebugReason: 'turn end random',
                                ignoreDamageReduction: Boolean(status?.metadata?.turnEndRandomEnemyIgnoreDamageReduction),
                                ignoreDestructibleDefense: Boolean(
                                    status?.metadata?.turnEndRandomEnemyIgnoreDestructibleDefense
                                ),
                                unpierceableBudgetMap: turnEndUnpierceableBudgetByRecipient,
                                unpierceableBudgetKey: mitigationBudgetKey,
                                standardMitigationBudgetMap: turnEndStandardMitigationBudgetByRecipient,
                                standardMitigationBudgetKey: mitigationBudgetKey,
                                percentMitigationStateMap: turnEndPercentMitigationStateByRecipient,
                                percentMitigationStateKey: mitigationBudgetKey,
                            });
                        }
                    }
                }

                const turnEndDrainNonBloodlineToSource = Math.max(
                    0,
                    Number(status?.metadata?.turnEndDrainNonBloodlineToSource) || 0
                );
                if (
                    turnEndDrainNonBloodlineToSource > 0 && unit.alive !== false &&
                    status?.sourceUsername &&
                    status.sourceUsername !== username &&
                    !isUnitImmuneToChakraLoss(unit)
                ) {
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: status.sourceUsername, sourceSlot: status.sourceSlot,
                        amount: turnEndDrainNonBloodlineToSource,
                    });
                    match.chakraPools = match.chakraPools || {};
                    const ownerPool = match.chakraPools[username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[status.sourceUsername] || createEmptyChakraCost();
                    let stolen = 0;
                    for (let i = 0; i < stealAmount; i += 1) {
                        const available = ['taijutsu', 'ninjutsu', 'genjutsu'].filter(
                            (type) => (Number(ownerPool[type]) || 0) > 0
                        );
                        if (!available.length) break;
                        const picked = available[Math.floor(Math.random() * available.length)];
                        ownerPool[picked] = Math.max(0, (Number(ownerPool[picked]) || 0) - 1);
                        sourcePool[picked] = (Number(sourcePool[picked]) || 0) + 1;
                        stolen += 1;
                    }
                    match.chakraPools[username] = ownerPool;
                    match.chakraPools[status.sourceUsername] = sourcePool;
                    noteChakraRemoved(match, { username: status.sourceUsername, slot: status.sourceSlot }, username, stolen, true);
                }

                const turnEndDrainRandomToSource = Math.max(
                    0, Number(status?.metadata?.turnEndDrainRandomToSource) || 0
                );
                const requiredSourceStatusId = status?.metadata?.turnEndDrainRandomToSourceRequiresSourceStatusId;
                const drainSource = status?.sourceUsername && Number.isInteger(status?.sourceSlot)
                    ? match.board?.[status.sourceUsername]?.[status.sourceSlot] : null;
                if (turnEndDrainRandomToSource > 0 && unit.alive !== false && drainSource && drainSource.alive !== false &&
                    status?.sourceUsername !== username && !isUnitImmuneToChakraLoss(unit) &&
                    (!requiredSourceStatusId || ensureUnitStateShape(drainSource).statuses.some((entry) =>
                        entry?.id === requiredSourceStatusId && (Number(entry?.remainingTurns) || 0) > 0))) {
                    const stealAmount = reduceOutgoingChakraLoss({
                        match, sourceUsername: status.sourceUsername, sourceSlot: status.sourceSlot,
                        amount: turnEndDrainRandomToSource,
                    });
                    match.chakraPools = match.chakraPools || {};
                    const targetPool = match.chakraPools[username] || createEmptyChakraCost();
                    const sourcePool = match.chakraPools[status.sourceUsername] || createEmptyChakraCost();
                    let stolen = 0;
                    for (let i = 0; i < stealAmount; i += 1) {
                        const available = chakraTypes.filter((type) => (Number(targetPool[type]) || 0) > 0);
                        if (!available.length) break;
                        const picked = available[Math.floor(Math.random() * available.length)];
                        targetPool[picked] = Math.max(0, (Number(targetPool[picked]) || 0) - 1);
                        sourcePool[picked] = (Number(sourcePool[picked]) || 0) + 1;
                        stolen += 1;
                    }
                    match.chakraPools[username] = targetPool;
                    match.chakraPools[status.sourceUsername] = sourcePool;
                    noteChakraRemoved(match, { username: status.sourceUsername, slot: status.sourceSlot }, username, stolen, true);
                }

                const turnEndRemoveRandomChakra = Math.max(
                    0,
                    Number(status?.metadata?.turnEndRemoveRandomChakra) || 0
                );
                if (turnEndRemoveRandomChakra > 0 && unit.alive !== false && !isUnitImmuneToChakraLoss(unit)) {
                    removeRandomChakraFromMatch({
                        match,
                        username,
                        amount: reduceOutgoingChakraLoss({
                            match, sourceUsername: status?.sourceUsername, sourceSlot: status?.sourceSlot,
                            amount: turnEndRemoveRandomChakra,
                        }),
                        source: { username: status?.sourceUsername, slot: status?.sourceSlot },
                    });
                }

                const turnEndHealPercentCurrent = Number(status?.metadata?.turnEndHealPercentCurrent) || 0;
                if (turnEndHealPercentCurrent > 0) {
                    const currentHp = Math.max(0, Number(unit?.hp) || 0);
                    const healAmount = (currentHp * turnEndHealPercentCurrent) / 100;
                    applyHealToUnit(unit, healAmount);
                }
                const turnEndHealFlat = Math.max(0, Number(status?.metadata?.turnEndHealFlat) || 0);
                if (turnEndHealFlat > 0) {
                    applyHealToUnit(unit, turnEndHealFlat + getSourceLowHealthHealingBonus({
                        match,
                        sourceUsername: status?.sourceUsername,
                        sourceSlot: status?.sourceSlot,
                        targetUnit: unit,
                    }), { excludeStatusId: status.id });
                }
                const turnEndHealthLoss = Math.max(0, Number(status?.metadata?.turnEndHealthLoss) || 0);
                if (turnEndHealthLoss > 0) {
                    applyHealthLossToUnit(unit, turnEndHealthLoss, {
                        match,
                        sourceSkillId: status?.sourceSkillId || null,
                        targetUsername: username,
                        targetSlot: unitSlot,
                        damageDebugReason: 'turn end health loss',
                    });
                }
                const turnEndHealthCapLoss = Math.max(
                    0,
                    Number(status?.metadata?.turnEndHealthCapLoss) || 0
                );
                if (turnEndHealthCapLoss > 0) {
                    applyHealthCapLossToUnit(unit, turnEndHealthCapLoss, {
                        match,
                        targetUsername: username,
                        targetSlot: unitSlot,
                    });
                }
                const turnEndDamageFromSourceCurrentHp = Boolean(
                    status?.metadata?.turnEndDamageFromSourceCurrentHp
                );
                if (
                    turnEndDamageFromSourceCurrentHp &&
                    status?.sourceUsername &&
                    Number.isInteger(status?.sourceSlot)
                ) {
                    const sourceUnit =
                        match.board?.[status.sourceUsername]?.[Number(status.sourceSlot)] || null;
                    const sourceCurrentHp = Math.max(0, Number(sourceUnit?.hp) || 0);
                    if (sourceCurrentHp > 0) {
                        const mitigationBudgetKey = `${username || ''}:${Number.isInteger(unitSlot) ? unitSlot : ''}`;
                        applyDamageToUnit(unit, sourceCurrentHp, {
                            match,
                            sourceUsername: status.sourceUsername,
                            sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                            targetUsername: username,
                            afflictionDamage: Boolean(status?.metadata?.afflictionDamage),
                            ignoreDamageReduction: Boolean(status?.metadata?.ignoreTargetDamageReduction),
                            ignoreDestructibleDefense: Boolean(
                                status?.metadata?.ignoreTargetDestructibleDefense
                            ),
                            unpierceableBudgetMap: turnEndUnpierceableBudgetByRecipient,
                            unpierceableBudgetKey: mitigationBudgetKey,
                            standardMitigationBudgetMap: turnEndStandardMitigationBudgetByRecipient,
                            standardMitigationBudgetKey: mitigationBudgetKey,
                            percentMitigationStateMap: turnEndPercentMitigationStateByRecipient,
                            percentMitigationStateKey: mitigationBudgetKey,
                        });
                    }
                }
                const turnEndGainChakra = status?.metadata?.turnEndGainChakra;
                // Chakra effects of a status stop once its holder has died (they still run on a living holder).
                if (turnEndGainChakra?.chakraType && unit.alive !== false) {
                    const turnEndGainAmount = Math.max(0, Number(turnEndGainChakra.amount) || 1);
                    const turnEndGainType =
                        typeof turnEndGainChakra.chakraType === 'string'
                            ? turnEndGainChakra.chakraType.trim().toLowerCase()
                            : '';
                    if (turnEndGainType === 'random') {
                        for (let i = 0; i < turnEndGainAmount; i += 1) {
                            const pick = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                            applyChakraGainToMatch({ match, username, chakraType: pick, amount: 1 });
                        }
                    } else {
                        applyChakraGainToMatch({
                            match,
                            username,
                            chakraType: turnEndGainType,
                            amount: turnEndGainAmount,
                        });
                    }
                }
                const turnEndSetHpToRaw = Number(status?.metadata?.turnEndSetHpTo);
                if (Number.isFinite(turnEndSetHpToRaw)) {
                    const nextHp = Math.max(0, turnEndSetHpToRaw);
                    const wasAlive = unit.alive !== false;
                    unit.hp = nextHp;
                    if (unit.hp <= 0) {
                        unit.alive = false;
                    }
                    if (wasAlive && unit.alive === false) {
                        triggerTeamMemberDeathHooks({
                            match,
                            deadUsername: username,
                            deadSlot: unitSlot,
                        });
                        triggerOwnerDeathHooks({
                            unit,
                            match,
                            username,
                            slot: unitSlot,
                        });
                    }
                }
                const turnEndModifyCooldownsSelf =
                    status?.metadata?.turnEndModifyCooldownsSelf &&
                    typeof status.metadata.turnEndModifyCooldownsSelf === 'object'
                        ? status.metadata.turnEndModifyCooldownsSelf
                        : null;
                if (turnEndModifyCooldownsSelf && username === endingUsername && !isUnitBanished(unit)) {
                    const cooldowns =
                        actorState.cooldowns && typeof actorState.cooldowns === 'object'
                            ? actorState.cooldowns
                            : {};
                    const operation =
                        typeof turnEndModifyCooldownsSelf.operation === 'string'
                            ? turnEndModifyCooldownsSelf.operation.trim().toLowerCase()
                            : 'add';
                    const amount = Number(turnEndModifyCooldownsSelf.amount) || 0;
                    const skillIds = Array.isArray(turnEndModifyCooldownsSelf.skillIds)
                        ? turnEndModifyCooldownsSelf.skillIds.filter((entry) => typeof entry === 'string' && entry)
                        : [];
                    skillIds.forEach((skillId) => {
                        const current = Math.max(0, Number(cooldowns[skillId]) || 0);
                        let next = current;
                        if (operation === 'set') {
                            next = Math.max(0, amount);
                        } else if (operation === 'max') {
                            next = Math.max(current, Math.max(0, amount));
                        } else if (operation === 'min') {
                            next = Math.max(0, Math.min(current, amount));
                        } else {
                            next = Math.max(0, current + amount);
                        }
                        if (next <= 0) {
                            delete cooldowns[skillId];
                        } else {
                            cooldowns[skillId] = next;
                        }
                    });
                    actorState.cooldowns = cooldowns;
                }
                const defenseRestoreConfig =
                    status?.metadata?.destructibleDefenseRestore &&
                    typeof status.metadata.destructibleDefenseRestore === 'object'
                        ? status.metadata.destructibleDefenseRestore
                        : null;
                if (defenseRestoreConfig && username === endingUsername) {
                    const turnsLeft = Math.max(0, Number(status?.metadata?._destructibleDefenseRestoreTurnsLeft) || 0);
                    if (turnsLeft > 0) {
                        const currentPoints = Math.max(
                            0,
                            Number(status?.metadata?.destructibleDefensePoints) || 0
                        );
                        const nextTurnsLeft = Math.max(0, turnsLeft - 1);
                        if (currentPoints > 0) {
                            if (nextTurnsLeft <= 0) {
                                const restoreTo = Math.max(
                                    0,
                                    Number(defenseRestoreConfig?.restoreTo) || currentPoints
                                );
                                status.metadata = {
                                    ...(status.metadata || {}),
                                    destructibleDefensePoints: restoreTo,
                                    _destructibleDefenseRestoreTurnsLeft: 0,
                                };
                            } else {
                                status.metadata = {
                                    ...(status.metadata || {}),
                                    _destructibleDefenseRestoreTurnsLeft: nextTurnsLeft,
                                };
                            }
                        } else {
                            status.metadata = {
                                ...(status.metadata || {}),
                                _destructibleDefenseRestoreTurnsLeft: 0,
                            };
                        }
                    }
                }
            });
            actorState.statuses = actorState.statuses
                .map((status) => {
                    if (!status || (status.remainingTurns || 0) <= 0) return null;
                    if (status?.id && endedOngoingStatuses.has(status.id)) return null;
                    const remaining = Number(status?.remainingTurns) || 0;
                    if (remaining >= 99 || Boolean(status?.metadata?.infiniteDuration)) {
                        if (status.fresh) {
                            return { ...status, fresh: false };
                        }
                        return status;
                    }
                    const durationAnchor =
                        status?.metadata?.turnDurationAnchor === 'source_turn'
                            ? 'source_turn'
                            : status?.metadata?.turnDurationAnchor === 'any_turn'
                            ? 'any_turn'
                            : 'owner_turn';
                    const shouldTickDuration =
                        durationAnchor === 'any_turn'
                            ? true
                            : durationAnchor === 'source_turn'
                            ? status?.sourceUsername === endingUsername
                            : username === endingUsername;
                    if (!shouldTickDuration) {
                        return status;
                    }
                    if (
                        Boolean(status?.metadata?.skipFirstTurnEndTick) &&
                        !Boolean(status?.metadata?._skipFirstTurnEndTickConsumed)
                    ) {
                        return {
                            ...status,
                            fresh: false,
                            metadata: {
                                ...(status.metadata || {}),
                                _skipFirstTurnEndTickConsumed: true,
                            },
                        };
                    }
                    if (status.fresh && !Boolean(status?.metadata?.triggerOnApply)) {
                        return { ...status, fresh: false };
                    }
                if (status.fresh && Boolean(status?.metadata?.triggerOnApply)) {
                    const nextRemaining = countDownRemainingTurns(status.remainingTurns);
                    if (nextRemaining <= 0) {
                        triggerSuperMultiSizeBurst({
                            status,
                            actorState,
                            sourceUsername: username,
                            sourceSlot: unitSlot,
                        });
                        triggerStoredStatusEffects({
                            match,
                            status,
                            targetUnit: unit,
                            targetState: actorState,
                            targetUsername: username,
                            targetSlot: unitSlot,
                            pendingStatuses: pendingExpireStatuses,
                        });
                        // Character Rules: "when this status ends" (ran out).
                        if (hasRules(status)) {
                            ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot: unitSlot, status,
                                info: { reason: 'expired' }, pendingStatuses: pendingExpireStatuses });
                        }
                    }
                    if (
                        nextRemaining <= 0 &&
                        status?.metadata?.onExpireApplyStatusToSelf?.statusId
                        ) {
                            applyExpireReplacementStatus({
                                pendingExpireStatuses,
                                sourceStatus: status,
                                replacement: status.metadata.onExpireApplyStatusToSelf,
                            });
                        }
                        return {
                            ...status,
                            fresh: false,
                            remainingTurns: nextRemaining,
                        };
                    }
                    const nextRemaining = countDownRemainingTurns(status.remainingTurns);
                    const turnEndRandomizeConfig =
                        status?.metadata?.turnEndRandomizeMetadataKeyFromOptions &&
                        typeof status.metadata.turnEndRandomizeMetadataKeyFromOptions === 'object'
                            ? status.metadata.turnEndRandomizeMetadataKeyFromOptions
                            : null;
                    if (nextRemaining <= 0 && turnEndRandomizeConfig) {
                        const metadataKey =
                            typeof turnEndRandomizeConfig.metadataKey === 'string' && turnEndRandomizeConfig.metadataKey
                                ? turnEndRandomizeConfig.metadataKey
                                : '';
                        const options = Array.isArray(turnEndRandomizeConfig.options)
                            ? turnEndRandomizeConfig.options
                            : Array.isArray(turnEndRandomizeConfig.values)
                            ? turnEndRandomizeConfig.values
                            : [];
                        if (metadataKey && options.length > 0) {
                            const currentValue = status?.metadata?.[metadataKey];
                            const chosenValue = chooseRandomOption(
                                options.filter(
                                    (entry) => !Boolean(turnEndRandomizeConfig.excludeCurrentValue) || entry !== currentValue
                                ),
                                currentValue
                            );
                            status.metadata = {
                                ...(status.metadata || {}),
                                [metadataKey]: chosenValue,
                            };
                            if (
                                typeof status?.metadata?.tooltipTextTemplate === 'string' &&
                                status.metadata.tooltipTextTemplate
                            ) {
                                status.metadata.tooltipText = renderTooltipTemplate(
                                    status.metadata.tooltipTextTemplate,
                                    status.metadata
                                );
                            }
                            const resetDuration = Math.max(
                                1,
                                Number(turnEndRandomizeConfig.resetDuration) || 1
                            );
                            return {
                                ...status,
                                fresh: false,
                                remainingTurns: resetDuration,
                            };
                        }
                    }
                    if (nextRemaining <= 0) {
                        triggerSuperMultiSizeBurst({
                            status,
                            actorState,
                            sourceUsername: username,
                            sourceSlot: unitSlot,
                        });
                        triggerStoredStatusEffects({
                            match,
                            status,
                            targetUnit: unit,
                            targetState: actorState,
                            targetUsername: username,
                            targetSlot: unitSlot,
                            pendingStatuses: pendingExpireStatuses,
                        });
                        // Character Rules: "when this status ends" (ran out).
                        if (hasRules(status)) {
                            ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot: unitSlot, status,
                                info: { reason: 'expired' }, pendingStatuses: pendingExpireStatuses });
                        }
                    }
                    if (nextRemaining <= 0 && status?.metadata?.onExpireApplyStatusToSelf?.statusId) {
                        applyExpireReplacementStatus({
                            pendingExpireStatuses,
                            sourceStatus: status,
                            replacement: status.metadata.onExpireApplyStatusToSelf,
                        });
                    }
                    return { ...status, remainingTurns: nextRemaining };
                })
                .filter((status) => status && (status.remainingTurns || 0) > 0);
            // Control effects broken by a stun or invulnerability still resolve their payoff.
            earlyEndedStatusesWithEffects.forEach((status) => {
                triggerStoredStatusEffects({
                    match,
                    status,
                    targetUnit: unit,
                    targetState: actorState,
                    targetUsername: username,
                    targetSlot: unitSlot,
                    pendingStatuses: pendingExpireStatuses,
                });
            });
            // Character Rules: "when this status ends" (a control effect interrupted).
            interruptedRuleStatuses.forEach((status) => {
                ruleRunner().fireStatus({ match, event: 'statusEnds', username, slot: unitSlot, status,
                    info: { reason: 'interrupted' }, pendingStatuses: pendingExpireStatuses });
            });
            if (pendingExpireStatuses.length > 0) {
                actorState.statuses.push(...pendingExpireStatuses);
                // Statuses a status leaves behind when it ends ("the following turn, Kimimaro
                // becomes invulnerable") were placed on a holding list; now that they are on the
                // character, they count as becoming invulnerable or freezing cooldowns.
                pendingExpireStatuses.forEach((placed) => {
                    const args = { targetState: actorState, statusId: placed?.id, metadata: placed?.metadata,
                        sourceUsername: placed?.sourceUsername, sourceSlot: placed?.sourceSlot };
                    noteInvulnerabilityGained(args);
                    noteCooldownsFrozen(args);
                });
            }
            refreshDerivedStatusTooltips(actorState);
        });
        if (username === endingUsername) {
            updateTeamPassiveAwakenings({ match, username, ownerTurnEnded: true });
            units.forEach((unit) => {
                if (!unit) return;
                const actorState = ensureUnitStateShape(unit);
                actorState.snapshots.ownerTurnEndHp = Math.max(0, Number(unit?.hp) || 0);
            });
        }
    });
    Object.entries(match.board || {}).forEach(([username, units]) => (Array.isArray(units) ? units : []).forEach((unit) => {
        if (!unit) return;
        const unitState = ensureUnitStateShape(unit);
        const snapshots = unitState.snapshots;
        if (username === endingUsername) {
            if (unit.alive !== false && !snapshots.tookDamageThisTurn) {
                // Character Rules: "when the owner's team ends a turn without the owner taking damage".
                ruleRunner().fireUnit({ match, event: 'undamagedTurn', username, slot: units.indexOf(unit) });
                (Array.isArray(unitState.statuses) ? unitState.statuses : []).forEach((status) => {
                    if (!isStatusActiveForMetadata(status, unit)) return;
                    const key = status?.metadata?.onUndamagedTurnStackMetadataKey;
                    const amount = Math.max(0, Number(status?.metadata?.onUndamagedTurnStackAmount) || 0);
                    if (key && amount > 0) changeStatusMetadataStack(status, key, amount);
                });
            }
            delete snapshots.tookDamageThisTurn;
        }
        delete snapshots.damageTakenInTurn;
        delete snapshots.damageTakenInTurnTriggered;
    }));
    syncLinkedStatuses(match);
    turnMitigationByMatch.delete(match);
    const pendingFrozenThralls = Array.isArray(match.pendingFrozenThralls)
        ? match.pendingFrozenThralls : [];
    match.pendingFrozenThralls = [];
    pendingFrozenThralls.forEach((thrall) => {
        const sourceUnit = match.board?.[thrall.sourceUsername]?.[thrall.sourceSlot];
        const deadUnit = match.board?.[thrall.deadUsername]?.[thrall.deadSlot];
        if (deadUnit) {
            const state = ensureUnitStateShape(deadUnit);
            state.statuses = state.statuses.filter((status) => status?.id !== thrall.statusId);
        }
        if (!sourceUnit || sourceUnit.alive === false) return;
        (match.players || []).filter((player) => player?.username &&
            player.username !== thrall.sourceUsername).forEach((player) => {
            (match.board?.[player.username] || []).forEach((enemyUnit, enemySlot) => {
                if (!enemyUnit || enemyUnit.alive === false) return;
                applyDamageToUnit(enemyUnit, thrall.amount, {
                    match, sourceUsername: thrall.sourceUsername,
                    sourceSlot: thrall.sourceSlot,
                    targetUsername: player.username, targetSlot: enemySlot,
                    skillClasses: thrall.skillClasses,
                    sourceSkillId: 'lissandra-iceborn-subjugation',
                    damageDebugReason: 'frozen_thrall',
                });
            });
        });
    });
};

const applyOnTeamMemberUseSkillBonuses = ({ match, actorState, actingUsername, skill, skillIsMental }) => {
    if (!match || !actorState || !actingUsername || !skill) return;
    const teamUnits = Array.isArray(match.board?.[actingUsername]) ? match.board[actingUsername] : [];
    if (!teamUnits.length) return;
    const costCountCache = new Map();

    const getCountForTypes = (energyTypes = []) => {
        const key = Array.isArray(energyTypes)
            ? energyTypes
                  .map((entry) => (typeof entry === 'string' ? entry.trim().toLowerCase() : ''))
                  .filter(Boolean)
                  .join('|')
            : '';
        if (!key) return 0;
        if (costCountCache.has(key)) return costCountCache.get(key);
        const count = getEffectiveEnergyCostCountForTypes(skill, actorState, energyTypes);
        costCountCache.set(key, count);
        return count;
    };

    teamUnits.forEach((teamUnit, teamSlot) => {
        if (!teamUnit || teamUnit.alive === false) return;
        const teamState = ensureUnitStateShape(teamUnit);
        (Array.isArray(teamState.statuses) ? teamState.statuses : []).forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return;
            const metadata = status?.metadata || {};
            const teamUseSkillClassesAny = Array.isArray(metadata.onTeamMemberUseSkillClassesAny)
                ? metadata.onTeamMemberUseSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            const teamSkillMatchesClassFilter =
                teamUseSkillClassesAny.length === 0 ||
                teamUseSkillClassesAny.some((entry) => hasSkillClass(skill?.classes || [], entry));
            if (!teamSkillMatchesClassFilter) return;

            const onTeamMemberUseSkillApplyStatusToOwner = metadata.onTeamMemberUseSkillApplyStatusToOwner;
            if (onTeamMemberUseSkillApplyStatusToOwner?.statusId) {
                const energyTypes = Array.isArray(onTeamMemberUseSkillApplyStatusToOwner.energyTypes)
                    ? onTeamMemberUseSkillApplyStatusToOwner.energyTypes
                    : chakraTypes;
                const matchCount = getCountForTypes(energyTypes);
                if (matchCount > 0) {
                    const nextMetadata = {
                        ...(onTeamMemberUseSkillApplyStatusToOwner.metadata || {}),
                    };
                    const scaleMetadataKeys = Array.isArray(
                        onTeamMemberUseSkillApplyStatusToOwner.scaleMetadataKeys
                    )
                        ? onTeamMemberUseSkillApplyStatusToOwner.scaleMetadataKeys.filter(
                              (key) => typeof key === 'string' && key
                          )
                        : [];
                    scaleMetadataKeys.forEach((key) => {
                        nextMetadata[key] = (Number(nextMetadata[key]) || 0) * matchCount;
                    });
                    applyStatus({
                        targetState: actorState,
                        statusId: onTeamMemberUseSkillApplyStatusToOwner.statusId,
                        duration: onTeamMemberUseSkillApplyStatusToOwner.duration,
                        sourceSkillId: status?.sourceSkillId || null,
                        sourceUsername: actingUsername || status?.sourceUsername || null,
                        sourceSlot: Number.isInteger(teamSlot)
                            ? teamSlot
                            : Number.isInteger(status?.sourceSlot)
                            ? status.sourceSlot
                            : null,
                        metadata: nextMetadata,
                        fresh: false,
                    });
                }
            }
        });
    });
};

const applyOnEnemyTeamMemberUseSkillBonuses = ({
    match,
    actorState,
    actingUsername,
    actorUnit = null,
    skill,
    skillIsMental,
}) => {
    if (!match || !actorState || !actingUsername || !skill) return;
    const opponent = (match.players || []).find((player) => player?.username && player.username !== actingUsername);
    const opponentUsername = opponent?.username;
    const opponentTeamUnits = opponentUsername ? match.board?.[opponentUsername] || [] : [];
    if (!opponentTeamUnits.length) return;
    opponentTeamUnits.forEach((teamUnit, teamSlot) => {
        if (!teamUnit || teamUnit.alive === false) return;
        const teamState = ensureUnitStateShape(teamUnit);
        (Array.isArray(teamState.statuses) ? teamState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, teamUnit)) return;
            const metadata = status?.metadata || {};
            const applyStatusToTarget = metadata.onEnemyTeamMemberUseSkillApplyStatusToTarget;
            if (!applyStatusToTarget?.statusId) return;
            const classFilter = Array.isArray(metadata.onEnemyTeamMemberUseSkillClassesAny)
                ? metadata.onEnemyTeamMemberUseSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            if (
                classFilter.length > 0 &&
                !classFilter.some((entry) => hasSkillClass(skill?.classes || [], entry))
            ) {
                return;
            }
            applyStatus({
                targetState: actorUnit ? ensureUnitStateShape(actorUnit) : teamState,
                statusId: applyStatusToTarget.statusId,
                duration: applyStatusToTarget.duration,
                sourceSkillId:
                    typeof applyStatusToTarget.sourceSkillId === 'string' && applyStatusToTarget.sourceSkillId
                        ? applyStatusToTarget.sourceSkillId
                        : skill?.id || status?.sourceSkillId || null,
                sourceUsername: opponentUsername || status?.sourceUsername || null,
                sourceSlot: Number.isInteger(teamSlot)
                    ? teamSlot
                    : Number.isInteger(status?.sourceSlot)
                    ? status.sourceSlot
                    : null,
                metadata: applyStatusToTarget.metadata || {},
                fresh: false,
            });
        });
    });
};

const applyOnEnemyIncreasedCostSkillBonuses = ({ match, actingUsername }) => {
    (match?.players || []).forEach((player) => {
        if (!player?.username || player.username === actingUsername) return;
        (match.board?.[player.username] || []).forEach((unit, slot) => {
            if (!unit || unit.alive === false) return;
            const state = ensureUnitStateShape(unit);
            // Character Rules: "when an enemy pays an increased cost".
            ruleRunner().fireUnit({ match, event: 'enemyPaysMore', username: player.username, slot });
            state.statuses.slice().forEach((status) => {
                if (!isStatusActiveForMetadata(status, unit)) return;
                const applyStatusToSelf = status?.metadata?.onEnemyIncreasedCostSkillApplyStatusToSelf;
                if (!applyStatusToSelf?.statusId) return;
                applyStatus({
                    targetState: state,
                    statusId: applyStatusToSelf.statusId,
                    duration: applyStatusToSelf.duration,
                    sourceSkillId: null,
                    sourceUsername: player.username,
                    sourceSlot: slot,
                    metadata: isPassiveStatus(status) ? markFromPassive(applyStatusToSelf.metadata) : applyStatusToSelf.metadata || {},
                    fresh: false,
                });
            });
        });
    });
};

const applyOnTeamMemberSuccessfulDamageBonuses = ({
    match,
    actingUsername,
    targetUnit,
    targetUsername,
    targetSlot = null,
    sourceSkillId = null,
    sourceSkillClasses = [],
    sourceSlot = null,
}) => {
    if (!match || !actingUsername || !targetUnit || !targetUsername) return;
    const teamUnits = Array.isArray(match.board?.[actingUsername]) ? match.board[actingUsername] : [];
    if (!teamUnits.length) return;
    const targetState = ensureUnitStateShape(targetUnit);
    teamUnits.forEach((teamUnit, teamSlot) => {
        if (!teamUnit || teamUnit.alive === false) return;
        const teamState = ensureUnitStateShape(teamUnit);
        (Array.isArray(teamState.statuses) ? teamState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, teamUnit)) return;
            const metadata = status?.metadata || {};
            const applyStatusToTarget = metadata.onTeamMemberSuccessfulDamageApplyStatusToTarget;
            if (!applyStatusToTarget?.statusId) return;
            const classFilter = Array.isArray(metadata.onTeamMemberSuccessfulDamageSkillClassesAny)
                ? metadata.onTeamMemberSuccessfulDamageSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            if (
                classFilter.length > 0 &&
                !classFilter.some((entry) => hasSkillClass(sourceSkillClasses, entry))
            ) {
                return;
            }
            applyStatus({
                targetState,
                statusId: applyStatusToTarget.statusId,
                duration: applyStatusToTarget.duration,
                sourceSkillId:
                    typeof applyStatusToTarget.sourceSkillId === 'string' && applyStatusToTarget.sourceSkillId
                        ? applyStatusToTarget.sourceSkillId
                        : sourceSkillId || status?.sourceSkillId || null,
                sourceUsername: status?.sourceUsername || actingUsername || null,
                sourceSlot: Number.isInteger(status?.sourceSlot)
                    ? status.sourceSlot
                    : Number.isInteger(teamSlot)
                    ? teamSlot
                    : null,
                metadata: applyStatusToTarget.metadata || {},
                fresh: false,
            });
        });
    });
};

const applyOnTeamMemberDamageTakenBonuses = ({
    match,
    actingUsername,
    targetUnit,
    targetUsername,
    targetSlot = null,
    sourceSkillId = null,
    sourceSkillClasses = [],
    sourceSlot = null,
    afflictionDamage = false,
}) => {
    if (!match || !actingUsername || !targetUnit || !targetUsername) return;
    const teamUnits = Array.isArray(match.board?.[targetUsername]) ? match.board[targetUsername] : [];
    if (!teamUnits.length) return;
    teamUnits.forEach((teamUnit, teamSlot) => {
        if (!teamUnit || teamUnit.alive === false) return;
        const teamState = ensureUnitStateShape(teamUnit);
        (Array.isArray(teamState.statuses) ? teamState.statuses : []).forEach((status) => {
            if (!isStatusActiveForMetadata(status, teamUnit)) return;
            const metadata = status?.metadata || {};
            const applyStatusToSelf = metadata.onTeamMemberDamageTakenApplyStatusToOwner;
            if (!applyStatusToSelf?.statusId) return;
            if (Boolean(applyStatusToSelf.ownerOnly) && Number(teamSlot) !== Number(targetSlot)) {
                return;
            }
            if (Boolean(applyStatusToSelf.allyOnly) && Number(teamSlot) === Number(targetSlot)) {
                return;
            }
            if (Boolean(applyStatusToSelf.enemyOnly) && actingUsername === targetUsername) return;
            if (afflictionDamage && Boolean(applyStatusToSelf.nonAfflictionOnly)) return;
            const classFilter = Array.isArray(metadata.onTeamMemberDamageTakenSkillClassesAny)
                ? metadata.onTeamMemberDamageTakenSkillClassesAny
                      .map((entry) => normalizeSkillClassName(entry))
                      .filter(Boolean)
                : [];
            if (
                classFilter.length > 0 &&
                !classFilter.some((entry) => hasSkillClass(sourceSkillClasses, entry))
            ) {
                return;
            }
            applyStatus({
                targetState: teamState,
                statusId: applyStatusToSelf.statusId,
                duration: applyStatusToSelf.duration,
                sourceSkillId:
                    typeof applyStatusToSelf.sourceSkillId === 'string' && applyStatusToSelf.sourceSkillId
                        ? applyStatusToSelf.sourceSkillId
                        : sourceSkillId || status?.sourceSkillId || null,
                sourceUsername: targetUsername || status?.sourceUsername || actingUsername || null,
                sourceSlot: Number.isInteger(teamSlot)
                    ? teamSlot
                    : Number.isInteger(status?.sourceSlot)
                    ? status.sourceSlot
                    : Number.isInteger(sourceSlot)
                    ? sourceSlot
                    : null,
                metadata: applyStatusToSelf.metadata || {},
                fresh: false,
            });
        });
    });
};

const applyOnOwnerDamagedByBaseDamageBonuses = ({
    match,
    targetState,
    targetUnit,
    sourceUsername,
    targetUsername,
    sourceSkillId = null,
    sourceSlot = null,
    sourceBaseDamage = 0,
}) => {
    if (!targetState || !targetUnit) return;
    const statuses = Array.isArray(targetState.statuses) ? targetState.statuses : [];
    statuses.forEach((status) => {
        if (!isStatusActiveForMetadata(status, targetUnit)) return;
        const metadata = status?.metadata || {};
        const trigger = metadata.onOwnerDamagedByBaseDamageAtLeastApplyStatusToOwner;
        if (!trigger?.statusId) return;
        if (Boolean(trigger.enemyOnly) && sourceUsername === targetUsername) return;
        const threshold = Math.max(0, Number(trigger.threshold) || 0);
        if (Math.max(0, Number(sourceBaseDamage) || 0) < threshold) return;
        if (Boolean(trigger.oncePerSourceSkillPerTurn) && sourceSkillId && targetState?.snapshots) {
            const turnCount = Math.max(0, Number(match?.economy?.turnCounts?.[sourceUsername || '']) || 0);
            const key = [
                targetUsername || '',
                sourceUsername || '',
                Number.isInteger(sourceSlot) ? sourceSlot : '',
                sourceSkillId,
                turnCount,
                status?.id || '',
            ].join('|');
            if (targetState.snapshots._ownerDamageThresholdTriggerKey === key) return;
            targetState.snapshots._ownerDamageThresholdTriggerKey = key;
        }
        applyStatus({
            targetState,
            statusId: trigger.statusId,
            duration: trigger.duration,
            sourceSkillId: sourceSkillId || status?.sourceSkillId || null,
            sourceUsername: sourceUsername || null,
            sourceSlot: Number.isInteger(sourceSlot) ? sourceSlot : null,
            metadata: trigger.metadata || {},
            fresh: false,
        });
    });
};

const applyTriggeredEffectsFromStatus = ({
    effects,
    match,
    status,
    targetUnit,
    targetState,
    targetUsername,
    targetSlot,
    pendingStatuses = null,
}) => {
    if (!Array.isArray(effects) || !effects.length || !targetUnit || !targetState) return;
    const mitigationBudgetKey = `${targetUsername || ''}:${Number.isInteger(targetSlot) ? targetSlot : ''}`;
    effects.forEach((effect) => {
        if (!effect || typeof effect !== 'object') return;
        const condition = effect?.condition;
        if (
            condition &&
            !doesEffectConditionMatch({
                condition,
                actorState: targetState,
                targetState,
                actorUnit: targetUnit,
                targetUnit,
                actorUsername: targetUsername,
                targetUsername,
            })
        ) {
            return;
        }
        if (effect.type === 'damage' || effect.type === 'health_steal_damage') {
            const isHealthStealDamage = effect.type === 'health_steal_damage';
            const bonus = getTargetStatusDamageBonus(effect, targetState);
            const statusMetadataKey = effect?.metadata?.bonusFromStatusMetadataKey;
            const statusBonus = statusMetadataKey
                ? Math.max(0, Number(status?.metadata?.[statusMetadataKey]) || 0) : 0;
            // bonusPerStatusMetadata: extra damage per point of a counter, on the recipient ('target')
            // or on the status's user ('self'), as it does in a skill's own damage.
            const perCounter = effect?.metadata?.bonusPerStatusMetadata;
            let counterBonus = 0;
            if (perCounter && typeof perCounter === 'object' && perCounter.statusId && perCounter.metadataKey) {
                const userUnit = perCounter.scope === 'self' && match && status?.sourceUsername && Number.isInteger(status?.sourceSlot)
                    ? match.board?.[status.sourceUsername]?.[status.sourceSlot] : null;
                const counterState = perCounter.scope === 'self' ? (userUnit ? ensureUnitStateShape(userUnit) : null) : targetState;
                const counterStatus = (counterState?.statuses || []).find((entry) =>
                    entry?.id === perCounter.statusId && (Number(entry?.remainingTurns) || 0) > 0);
                counterBonus = Math.max(0, Number(counterStatus?.metadata?.[perCounter.metadataKey]) || 0) *
                    (Number(perCounter.multiplier) || 0);
            }
            let amount = Math.max(0, Number(effect?.amount) || 0) + bonus + statusBonus + counterBonus;
            const sourceUsername = status?.sourceUsername || null;
            const sourceSlot = Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null;
            // A line that waits ("the following turn, deal 30 damage") opts in to the user's damage
            // bonuses and penalties as they stand when it lands, like the same line used now.
            if (effect?.metadata?.sourceDamageBonuses === true && match && sourceUsername && Number.isInteger(sourceSlot)) {
                const bonusUnit = match.board?.[sourceUsername]?.[sourceSlot];
                if (bonusUnit && bonusUnit.alive !== false) {
                    const change = resolveEffectDamageAmount({
                        effect: { type: 'damage', amount: 0, metadata: { afflictionDamage: Boolean(effect?.metadata?.afflictionDamage) } },
                        actorState: ensureUnitStateShape(bonusUnit), actorUnit: bonusUnit, targetState, targetUnit,
                        skillClasses: withEffectDamageType(Array.isArray(effect?.metadata?.skillClasses) ? effect.metadata.skillClasses : [], effect),
                    });
                    amount = Math.max(0, amount + change);
                }
            }
            amount = capEffectDamage(effect, amount);
            if (amount <= 0) return;
            const sourceUnit =
                isHealthStealDamage &&
                match &&
                sourceUsername &&
                Number.isInteger(sourceSlot) &&
                Array.isArray(match.board?.[sourceUsername])
                    ? match.board[sourceUsername][sourceSlot]
                    : null;
            if (isHealthStealDamage && sourceUnit) {
                applyHealthStealToUnit({
                    targetUnit,
                    sourceUnit,
                    rawAmount: amount,
                    context: {
                        match,
                        sourceSkillId: status?.sourceSkillId || null,
                        sourceUsername,
                        sourceSlot,
                        targetUsername,
                        targetSlot,
                        afflictionDamage: Boolean(effect?.metadata?.afflictionDamage),
                        skillClasses: withEffectDamageType(Array.isArray(effect?.metadata?.skillClasses)
                            ? effect.metadata.skillClasses
                            : [], effect),
                        damageDebugReason: 'status effect',
                        ignoreDestructibleDefense: Boolean(effect?.metadata?.ignoreDestructibleDefense),
                        unpierceableBudgetMap: new Map(),
                        unpierceableBudgetKey: mitigationBudgetKey,
                        standardMitigationBudgetMap: new Map(),
                        standardMitigationBudgetKey: mitigationBudgetKey,
                        percentMitigationStateMap: new Map(),
                        percentMitigationStateKey: mitigationBudgetKey,
                    },
                });
            } else {
                applyDamageToUnit(targetUnit, amount, {
                    match,
                    sourceSkillId: status?.sourceSkillId || null,
                    sourceUsername,
                    sourceSlot,
                    targetUsername,
                    afflictionDamage: Boolean(effect?.metadata?.afflictionDamage),
                    skillClasses: withEffectDamageType(Array.isArray(effect?.metadata?.skillClasses) ? effect.metadata.skillClasses : [], effect),
                    damageDebugReason: 'status effect',
                    ignoreDamageReduction: Boolean(effect?.metadata?.ignoreDamageReduction),
                    ignoreDestructibleDefense: Boolean(effect?.metadata?.ignoreDestructibleDefense),
                    unpierceableBudgetMap: new Map(),
                    unpierceableBudgetKey: mitigationBudgetKey,
                    standardMitigationBudgetMap: new Map(),
                    standardMitigationBudgetKey: mitigationBudgetKey,
                    percentMitigationStateMap: new Map(),
                    percentMitigationStateKey: mitigationBudgetKey,
                });
            }
            return;
        }
        if (effect.type === 'apply_status' && effect.statusId) {
            const effectMetadata = effect.metadata || {};
            const appliesStun = Boolean(effectMetadata.cannotUseSkills) ||
                Boolean(effectMetadata.cannotUseHarmfulSkills) ||
                Boolean(effectMetadata.cannotUseNonMentalSkills) ||
                Boolean(effectMetadata.cannotUseNonStrategicSkills) ||
                (Array.isArray(effectMetadata.cannotUseSkillClasses) &&
                    effectMetadata.cannotUseSkillClasses.length > 0) ||
                (Array.isArray(effectMetadata.cannotUseSkillIndices) &&
                    effectMetadata.cannotUseSkillIndices.length > 0);
            if (appliesStun && (hasStatusMetadataFlag(targetState, 'cannotBeStunned') ||
                (isPartialStunMetadata(effect.statusId, effectMetadata) &&
                    hasStatusMetadataFlag(targetState, 'ignoresPartialStuns'))) &&
                !effectMetadata.cannotIgnoreStuns &&
                !hasStatusMetadataFlag(targetState, 'cannotIgnoreStuns')) {
                applyStatus({
                    targetState, statusId: 'stun_ignored_notification',
                    duration: effect.duration, sourceSkillId: status?.sourceSkillId || null,
                    sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    metadata: { harmful: true, tooltipText: effectMetadata.tooltipText || 'This character is stunned.' },
                    fresh: Boolean(effect.fresh),
                });
                return;
            }
            if (effect.scope === 'all-allies' && match && status?.sourceUsername) {
                const teamUnits = Array.isArray(match.board?.[status.sourceUsername])
                    ? match.board[status.sourceUsername]
                    : [];
                teamUnits.forEach((teamUnit) => {
                    if (!teamUnit || teamUnit.alive === false) return;
                    applyStatus({
                        targetState: ensureUnitStateShape(teamUnit),
                        statusId: effect.statusId,
                        duration: effect.duration,
                        sourceSkillId: status?.sourceSkillId || null,
                        sourceUsername: status?.sourceUsername || null,
                        sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                        metadata: effect.metadata || {},
                        fresh: false,
                        targetUnit: teamUnit,
                    });
                });
                return;
            }
            applyStatus({
                targetState: Array.isArray(pendingStatuses) ? { statuses: pendingStatuses } : targetState,
                statusId: effect.statusId,
                duration: effect.duration,
                sourceSkillId: status?.sourceSkillId || null,
                sourceUsername: status?.sourceUsername || null,
                sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                // Settings read from the holder (its health, its stacks) come from the real character,
                // even while the status waits on a holding list.
                metadata: Array.isArray(pendingStatuses)
                    ? resolveHolderScaledMetadata({ metadata: effect.metadata || {}, targetState, targetUnit })
                    : effect.metadata || {},
                fresh: Boolean(effect.fresh),
                targetUnit,
            });
            if (!Array.isArray(pendingStatuses)) {
                applyPassiveStunDamage({
                    match, sourceUsername: status?.sourceUsername || null,
                    sourceSlot: Number.isInteger(status?.sourceSlot) ? status.sourceSlot : null,
                    sourceSkillId: status?.sourceSkillId || null,
                    targetUnit, targetUsername, targetSlot, statusId: effect.statusId,
                });
            }
            return;
        }
        if (effect.type === 'heal') {
            const amount = Math.max(0, Number(effect?.amount) || 0);
            if (amount <= 0) return;
            applyHealToUnit(targetUnit, amount + getSourceLowHealthHealingBonus({
                match,
                sourceUsername: status?.sourceUsername,
                sourceSlot: status?.sourceSlot,
                targetUnit,
            }));
            return;
        }
        if (effect.type === 'gain_chakra') {
            const amount = Math.max(0, Number(effect?.amount) || 0);
            if (amount <= 0 || !targetUsername) return;
            const rawType = typeof effect?.chakraType === 'string' ? effect.chakraType.trim().toLowerCase() : '';
            if (rawType === 'random') {
                for (let i = 0; i < amount; i += 1) {
                    const pick = chakraTypes[Math.floor(Math.random() * chakraTypes.length)];
                    applyChakraGainToMatch({
                        match,
                        username: targetUsername,
                        chakraType: pick,
                        amount: 1,
                    });
                }
                return;
            }
            applyChakraGainToMatch({
                match,
                username: targetUsername,
                chakraType: rawType,
                amount,
            });
            return;
        }
        if (effect.type === 'cleanse_statuses') {
            const maxCountRaw = Number(effect?.count);
            const maxCount = Number.isFinite(maxCountRaw) && maxCountRaw >= 0 ? Math.floor(maxCountRaw) : 0;
            const removeAll = maxCount <= 0;
        const sourceRelation =
            typeof effect?.sourceRelation === 'string' ? effect.sourceRelation.trim().toLowerCase() : 'any';
        const exactStatusIds = [
            ...(typeof effect?.statusId === 'string' && effect.statusId ? [effect.statusId] : []),
            ...(Array.isArray(effect?.statusIdsAny)
                ? effect.statusIdsAny.filter((entry) => typeof entry === 'string' && entry)
                : []),
        ];
        const metadataAny = Array.isArray(effect?.metadataAny)
            ? effect.metadataAny.filter((entry) => typeof entry === 'string' && entry)
            : [];
            targetState.statuses = (Array.isArray(targetState.statuses) ? targetState.statuses : []).filter((entry) => {
                if (!entry || (Number(entry?.remainingTurns) || 0) <= 0) return true;
                if (!removeAll && maxCount > 0) {
                    // handled by removed counter below
                }
                if (Boolean(entry?.metadata?.cannotBeCleansed)) return true;
                const sourceUsername = entry?.sourceUsername || '';
                const fromEnemy =
                    Boolean(sourceUsername) && Boolean(targetUsername) && sourceUsername !== targetUsername;
                const fromAlly =
                    Boolean(sourceUsername) && Boolean(targetUsername) && sourceUsername === targetUsername;
                if (sourceRelation === 'enemy' && !fromEnemy) return true;
                if (sourceRelation === 'ally' && !fromAlly) return true;
                if (exactStatusIds.length > 0 && !exactStatusIds.includes(entry?.id)) return true;
                if (Boolean(effect?.harmfulOnly) && !Boolean(entry?.metadata?.harmful)) return true;
                if (metadataAny.length > 0) {
                    const hasAny = metadataAny.some((key) => Boolean(entry?.metadata?.[key]));
                    if (!hasAny) return true;
                }
                if (!removeAll) {
                    effect._removedCount = Math.max(0, Number(effect._removedCount) || 0);
                    if (effect._removedCount >= maxCount) return true;
                    effect._removedCount += 1;
                }
                return false;
            });
            refreshDerivedStatusTooltips(targetState);
        }
    });
};

const getAliveEnemyRecipients = ({ match, username }) => {
    if (!match || !username) return [];
    return (match.players || [])
        .filter((player) => player?.username && player.username !== username)
        .flatMap((player) => {
            const enemyUsername = player.username;
            const enemyUnits = Array.isArray(match.board?.[enemyUsername]) ? match.board[enemyUsername] : [];
            return enemyUnits
                .map((enemyUnit, enemySlot) => ({
                    unit: enemyUnit,
                    slot: enemySlot,
                    username: enemyUsername,
                }))
                .filter((entry) => entry?.unit && entry.unit.alive !== false && !isUnitBanished(entry.unit));
        });
};

const applyTriggeredEffectsToRecipients = ({
    effects,
    match,
    status,
    recipients,
    pendingStatuses = null,
}) => {
    if (!Array.isArray(effects) || !effects.length || !Array.isArray(recipients) || !recipients.length) return;
    recipients.forEach((recipient) => {
        if (!recipient?.unit || recipient.unit.alive === false) return;
        const targetState = ensureUnitStateShape(recipient.unit);
        applyTriggeredEffectsFromStatus({
            effects,
            match,
            status,
            targetUnit: recipient.unit,
            targetState,
            targetUsername: recipient.username || null,
            targetSlot: Number.isInteger(recipient.slot) ? recipient.slot : null,
            pendingStatuses,
        });
    });
};

const swapBoardPositions = ({ match, unitA, unitB }) => {
    if (!match || !unitA || !unitB || unitA === unitB) return;
    const usernameA = unitA.username || null;
    const usernameB = unitB.username || null;
    const slotA = Number.isInteger(unitA.slot) ? unitA.slot : null;
    const slotB = Number.isInteger(unitB.slot) ? unitB.slot : null;
    if (!usernameA || !usernameB || slotA === null || slotB === null) return;
    const boardA = Array.isArray(match.board?.[usernameA]) ? match.board[usernameA] : null;
    const boardB = Array.isArray(match.board?.[usernameB]) ? match.board[usernameB] : null;
    if (!boardA || !boardB) return;
    const sameBoard = usernameA === usernameB;
    if (sameBoard) {
        const temp = boardA[slotA];
        boardA[slotA] = boardA[slotB];
        boardA[slotB] = temp;
        if (boardA[slotA]) boardA[slotA].slot = slotA;
        if (boardA[slotB]) boardA[slotB].slot = slotB;
    } else {
        const temp = boardA[slotA];
        boardA[slotA] = boardB[slotB];
        boardB[slotB] = temp;
        if (boardA[slotA]) boardA[slotA].slot = slotA;
        if (boardB[slotB]) boardB[slotB].slot = slotB;
    }
    const nextSlotA = slotB;
    const nextSlotB = slotA;
    if (unitA) unitA.slot = nextSlotA;
    if (unitB) unitB.slot = nextSlotB;
};

const triggerStoredStatusEffects = ({
    match,
    status,
    targetUnit,
    targetState,
    targetUsername,
    targetSlot,
    pendingStatuses = null,
}) => {
    if (!status || !match || !targetUnit || !targetState) return;
    // healRemainingDefenseOnExpire: when the status runs out, its holder heals by the destructible
    // defense it still has (Sand Reconstruction). A defense already broken has nothing left.
    if (status?.metadata?.healRemainingDefenseOnExpire && targetUnit.alive !== false) {
        const left = Math.max(0, Number(status.metadata.destructibleDefensePoints) || 0);
        if (left > 0) applyHealToUnit(targetUnit, left);
    }
    const endSourceStatusIds = Array.isArray(status?.metadata?.endSourceStatusIdsOnExpire)
        ? status.metadata.endSourceStatusIdsOnExpire : [];
    const expiringSourceUnit = status?.sourceUsername && Number.isInteger(status?.sourceSlot)
        ? match.board?.[status.sourceUsername]?.[status.sourceSlot] : null;
    if (endSourceStatusIds.length > 0 && expiringSourceUnit) {
        const sourceState = ensureUnitStateShape(expiringSourceUnit);
        sourceState.statuses = sourceState.statuses.filter((entry) => !endSourceStatusIds.includes(entry?.id));
    }
    const selfEffects = Array.isArray(status?.metadata?.onExpireEffects) ? status.metadata.onExpireEffects : [];
    if (selfEffects.length > 0) {
        applyTriggeredEffectsFromStatus({
            effects: selfEffects,
            match,
            status,
            targetUnit,
            targetState,
            targetUsername,
            targetSlot,
            pendingStatuses,
        });
    }
    const enemyTeamEffects = Array.isArray(status?.metadata?.onExpireEffectsToEnemiesOfSource)
        ? status.metadata.onExpireEffectsToEnemiesOfSource
        : [];
    if (enemyTeamEffects.length > 0 && status?.sourceUsername) {
        applyTriggeredEffectsToRecipients({
            effects: enemyTeamEffects,
            match,
            status,
            recipients: getAliveEnemyRecipients({
                match,
                username: status.sourceUsername,
            }),
            pendingStatuses,
        });
    }
    const inactionEffects = Array.isArray(status?.metadata?.onExpireEffectsIfNoNewSkillUsed)
        ? status.metadata.onExpireEffectsIfNoNewSkillUsed
        : [];
    if (inactionEffects.length > 0) {
        const snapshot = Number(status?.metadata?.skillUseCountSnapshot) || 0;
        const currentCount = Number(targetState?.totalSkillUseCount) || 0;
        if (currentCount <= snapshot) {
            applyTriggeredEffectsFromStatus({
                effects: inactionEffects,
                match,
                status,
                targetUnit,
                targetState,
                targetUsername,
                targetSlot,
                pendingStatuses,
            });
        }
    }
};

const applyOnOwnerSkillCooldownFinishedBonuses = ({
    match,
    ownerUsername,
    ownerSlot,
    ownerUnit,
    finishedSkillId,
}) => {
    if (!match || !ownerUsername || !ownerUnit || !finishedSkillId) return;
    const ownerState = ensureUnitStateShape(ownerUnit);
    (Array.isArray(ownerState.statuses) ? ownerState.statuses : []).forEach((status) => {
        if (!isStatusActiveForMetadata(status, ownerUnit)) return;
        const config = status?.metadata?.onOwnerSkillCooldownFinishedApplyStatusToRandomEnemy;
        if (!config?.statusId) return;
        const restrictedSkillIds = Array.isArray(config.skillIds)
            ? config.skillIds.filter((entry) => typeof entry === 'string' && entry)
            : [];
        if (restrictedSkillIds.length > 0 && !restrictedSkillIds.includes(finishedSkillId)) return;
        const chancePercent = Number(config.chancePercent);
        if (Number.isFinite(chancePercent) && chancePercent >= 0 && chancePercent < 100) {
            if (!rollPercentSuccess(chancePercent)) return;
        }
        const aliveEnemies = getAliveEnemyRecipients({
            match,
            username: ownerUsername,
        });
        if (!aliveEnemies.length) return;
        const picked = pickRandomEntry(aliveEnemies);
        if (!picked?.unit) return;
        const pickedState = ensureUnitStateShape(picked.unit);
        applyStatus({
            targetState: pickedState,
            statusId: config.statusId,
            duration: config.duration,
            sourceSkillId:
                typeof config.sourceSkillId === 'string' && config.sourceSkillId
                    ? config.sourceSkillId
                    : status?.sourceSkillId || null,
            sourceUsername: ownerUsername,
            sourceSlot: Number.isInteger(ownerSlot)
                ? ownerSlot
                : Number.isInteger(status?.sourceSlot)
                ? status.sourceSlot
                : null,
            metadata: config.metadata || {},
            fresh: false,
        });
    });
};

const getTurnEndExtraCooldownTicksForSkill = (actorState, skillId) => {
    if (!skillId) return 0;
    const statuses = Array.isArray(actorState?.statuses) ? actorState.statuses : [];
    return statuses.reduce((sum, status) => {
        const remaining = Number(status?.remainingTurns) || 0;
        if (remaining <= 0) return sum;
        const metadata = status?.metadata || {};
        const allSkills = Math.max(0, Number(metadata?.ownerTurnEndExtraCooldownTicksAllSkills) || 0);
        const bySkillId =
            metadata?.ownerTurnEndExtraCooldownTicksBySkillId &&
            typeof metadata.ownerTurnEndExtraCooldownTicksBySkillId === 'object'
                ? Math.max(0, Number(metadata.ownerTurnEndExtraCooldownTicksBySkillId[skillId]) || 0)
                : 0;
        return sum + allSkills + bySkillId;
    }, 0);
};

const tickCooldownsForTurnEnd = ({ match, endingUsername }) => {
    if (!match || !endingUsername) return;
    const units = match.board?.[endingUsername] || [];
    units.forEach((unit, unitSlot) => {
        const actorState = ensureUnitStateShape(unit);
        const startedThisTurn =
            actorState._cooldownsStartedThisTurn && typeof actorState._cooldownsStartedThisTurn === 'object'
                ? actorState._cooldownsStartedThisTurn
                : {};
        const freezeActive = hasStatusMetadataFlag(actorState, 'freezeCooldowns');
        if (hasStatusMetadataFlag(actorState, 'freezeCooldowns')) {
            const cooldowns =
                actorState.cooldowns && typeof actorState.cooldowns === 'object' ? actorState.cooldowns : {};
            Object.keys(cooldowns).forEach((skillId) => {
                if (!startedThisTurn[skillId]) return;
                const current = Math.max(0, Number(cooldowns[skillId]) || 0);
                const next = Math.max(0, current - 1);
                if (next <= 0) {
                    delete cooldowns[skillId];
                    if (current > 0) {
                        applyOnOwnerSkillCooldownFinishedBonuses({
                            match,
                            ownerUsername: endingUsername,
                            ownerSlot: unitSlot,
                            ownerUnit: unit,
                            finishedSkillId: skillId,
                        });
                    }
                } else {
                    cooldowns[skillId] = next;
                }
            });
            actorState.cooldowns = cooldowns;
            actorState._cooldownsStartedThisTurn = {};
            return;
        }
        const cooldowns =
            actorState.cooldowns && typeof actorState.cooldowns === 'object' ? actorState.cooldowns : {};
        Object.keys(cooldowns).forEach((skillId) => {
            const current = Math.max(0, Number(cooldowns[skillId]) || 0);
            const extraTicks = getTurnEndExtraCooldownTicksForSkill(actorState, skillId);
            const next = Math.max(0, current - 1 - extraTicks);
            if (next <= 0) {
                delete cooldowns[skillId];
                if (current > 0) {
                    applyOnOwnerSkillCooldownFinishedBonuses({
                        match,
                        ownerUsername: endingUsername,
                        ownerSlot: unitSlot,
                        ownerUnit: unit,
                        finishedSkillId: skillId,
                    });
                }
            } else {
                cooldowns[skillId] = next;
            }
        });
        actorState.cooldowns = cooldowns;
        if (!freezeActive) {
            actorState._cooldownsStartedThisTurn = {};
        }
    });
};

const METADATA_REGISTRY = {
    adaptivePaintingActive: true,
    afflictionDamagePerTurn: true,
    cannotBeIgnored: true,
    cannotBeKilled: true,
    cannotBeRemoved: true,
    clayMoldExtraDefense: true,
    consumeChargeStatusId: true,
    consumeStackOnSkillUseExceptInvul: true,
    cooldownIncrease: true,
    cooldownReduction: true,
    damageDealtFlatModifier: true,
    damageOnHarmfulSkillUsePiercing: true,
    damageOnSkillUseAffliction: true,
    damageOnSkillUsePiercing: true,
    damagePerTurn: true,
    damageReductionUnpierceableFlat: true,
    damageTakenFromSkillClassModifiers: true,
    damageToTargetingEnemiesPiercing: true,
    destructibleDefensePermanent: true,
    destructibleDefensePointsPerTurn: true,
    durationPerChargeBonus: true,
    enemySkillCooldownIncreaseOnUse: true,
    energyCostIncrease: true,
    energyDrainResistance: true,
    ignoreCounters: true,
    ignoreHarmfulNonDamageEffects: true,
    ignoreHelpfulNonEnergyEffects: true,
    ignoreReflects: true,
    immuneToEnergyDrain: true,
    immuneToNonConditionalAfflictionDamage: true,
    immuneToStun: true,
    invulnerableToAfflictionSkills: true,
    invulnerableToEnemyDamage: true,
    invulnerableToEnergySkills: true,
    invulnerableToFriendlySkills: true,
    invulnerableToHarmfulSkills: true,
    invulnerableToMentalSkills: true,
    invulnerableToNonStrategicSkills: true,
    invulnerableToPhysicalSkills: true,
    maxStacks: true,
    onApplyGainChakra: true,
    onExpireIfUnusedEffects: true,
    reflectOnEnemyHarmfulNonMental: true,
    retaliateOnIncomingHarmfulPhysicalDamage: true,
    revealInvisibleSkills: true,
    skillClassDamageDealtModifiers: true,
    skillCooldownOverridesBySkillId: true,
    stackable: true,
    stunDurationReduction: true,
};

module.exports = {
    setTowerHooks,
    DEFAULT_HP,
    MAX_CHARACTER_HEALTH,
    getCharacterMaxHealth,
    getCharacterStartingHealth,
    buildInitialBoard,
    getSkillTargetType,
    resolveEffectiveSkill,
    computeTargetOptions,
    validateTargetSelection,
    resolvePendingTurnSkills,
    computeEffectiveEnergyCost,
    getLivingTeamPassiveChakraCount,
    tickStatusesForTurnEnd,
    tickCooldownsForTurnEnd,
    getSkillCooldownRemaining,
    doesActorSatisfySkillCondition,
    isSkillIndexBlockedForActor,
    isActorUnableToUseSkills,
    isUnitStunnedForSkill,
    skillHasHarmfulEffects,
    isUnitInvulnerableForSkill,
    doesSkillIgnoreInvulnerability,
    getUnitState,
    applyHealToUnit,
    cleanseHarmfulStatuses,
    reviveUnitToHp,
    applyDamageToUnit,
    applyStatus,
    hasSkillClass,
    purgeTetheredStatusesOnSourceDeath,
    selectTurnStartChoiceTarget,
    queueTurnStartChoicePrompts,
};
