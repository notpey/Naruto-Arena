// Character Rules: statuses that react to what happens in a match.
//
// A status (or a passive) can carry `rules` in its metadata. Each rule reads as one sentence:
//   { when: { event, ...filters }, if: [checks], do: [actions] }
// "When this happens, if every check passes, do these things." Rules fire top to bottom, and a
// chain of rules triggering rules stops after MAX_RULE_CHAIN steps in one moment, so a rule that
// triggers itself cannot stall a match.
//
// Counters are plain numbers in the status's metadata (metadata.charges), the same place the
// engine's existing stacks live, so existing damage scaling and checks read them unchanged.
//
// Only statuses that carry rules are touched here. Every other status, and every current
// character, runs on the engine's existing settings exactly as before.
//
// The battle engine passes its own functions in (createRuleRunner(api)), so rule damage, healing
// and statuses go through the same code as everything else and come out identical.

const MAX_RULE_CHAIN = 10;

// Events this runner understands, and the extra filters each one takes:
//   matchStart                         the match begins
//   turnEnds    { whose }              'owner' (default): the turn of the team holding the status
//                                      'caster': the turn of the team that placed it
//                                      'enemy': the turn of the holder's enemies (so the holder's
//                                      own turn is about to begin)
//   countered                          this status countered an enemy skill
//   statusEnds  { reasons }            why it ended: 'expired', 'interrupted' (a control effect
//                                      broken by a stun or invulnerability), 'casterDied',
//                                      'ownerDied'; all reasons when left out
//   healthBelow { who, below }         'ally' (default, the owner's allies) or 'owner' has health
//                                      under `below`
//   statusApplied                      this status was just placed by a skill
//   ownerUsesSkill { skillIds, classesAny, harmfulOnly }
//                                      the owner uses a skill (before its effects resolve)
//   enemySkillOnOwner { classesAny, harmfulOnly, damagingOnly }
//                                      an enemy uses a skill on the owner; 'attacker' is that enemy
//   ownerKills  { skillIds, classesAny, relation }
//                                      the owner kills a unit ('enemy', 'ally' or 'any' relation)
//   unitDies    { who }                'owner' (default), 'ally' or 'enemy' of the owner dies
//   damaged                            the owner takes damage
//   undamagedTurn                      the owner's team ends a turn in which the owner took none
//   ownerStuns                         a skill of the owner stuns an enemy
//   enemyPaysMore                      an enemy uses a skill that costs more than usual
//   skillCountered { whose, skillIds, classesAny }
//                                      an enemy counter cancels a skill of 'owner' (default) or
//                                      of 'caster' (the character who placed this status)
//   teamUsesSkill { nameIncludes, classesAny, harmfulOnly, alliesOnly }
//                                      the holder or an ally uses a skill (before its effects
//                                      resolve); nameIncludes matches part of the skill's name
//                                      ("Major Summoning"), alliesOnly leaves out the holder's own
//
// Success events. Each takes { whose }: 'owner' (default, the holder did it) or 'team' (the holder
// or an ally did it). They fire only when the thing actually happened, never on an attempt:
//   counterSucceeds { whose, classesAny }  a counter cancelled an enemy skill. A trap or reaction
//                                      that lets the skill land is trapSprung, not this.
//   trapSprung  { whose, classesAny }  a counter or trap went off without cancelling the skill
//   reflectSucceeds { whose, classesAny } a reflect sent an enemy skill back
//   becomesInvulnerable { whose }      gained an invulnerability that works ("cannot become
//                                      invulnerable" blocks it, and then this does not fire)
//   chakraRemoved { whose, stolenOnly } removed or stole enemy chakra; info.amount is how much
//                                      actually left the enemy pool
//   cooldownIncreased { whose }        increased or froze ("paralyzed") an enemy cooldown
//   questCompleted                     the holder's quest was just completed
// 'damaged' also takes { classesAny, fromEnemyOnly, fromAllyOnly }: only hits from skills of those
// classes, only hits from the enemy team, or only hits from the holder's allies (never the holder).
//
// A rule may also carry `chance` (1-99): it then fires only that percent of the time, and
// `limit: { perTurn, total }`: it fires at most that many times in one turn, or in the match.
// ('once: true' is the same as limit.total 1, kept for rules already saved that way.)
// Actions may land on 'randomEnemy': one living enemy, picked at random each time, or on
// 'otherAllies': the holder's living allies, leaving the holder out.
const RULE_EVENTS = ['matchStart', 'turnEnds', 'countered', 'statusEnds', 'healthBelow', 'statusApplied',
    'ownerUsesSkill', 'enemySkillOnOwner', 'ownerKills', 'unitDies', 'damaged', 'undamagedTurn', 'ownerStuns',
    'enemyPaysMore', 'skillCountered', 'teamUsesSkill',
    'counterSucceeds', 'trapSprung', 'reflectSucceeds', 'becomesInvulnerable', 'chakraRemoved', 'cooldownIncreased', 'questCompleted'];

// Actions beyond ordinary effects (damage, heal, apply_status, gain_chakra and the rest, run by the engine).
//   quest_progress { amount, perEventAmount }  adds to the holder's quest (a passive quest with a
//                                      progressGoal). perEventAmount multiplies by the event's own
//                                      amount (1 progress per chakra removed). Negative amounts
//                                      take progress away; progress never drops below 0.
//   adjust_cooldown { skillIds, amount }  adds turns to (or, negative, takes turns off) cooldowns
//                                      on the recipient: the listed skills, or every skill
//                                      already on cooldown when skillIds is left out
const RULE_ACTIONS = ['add_counter', 'clear_cooldown', 'remove_status', 'grant_skill_use', 'quest_progress', 'adjust_cooldown'];
const SUCCESS_EVENTS = ['counterSucceeds', 'trapSprung', 'reflectSucceeds', 'becomesInvulnerable', 'chakraRemoved', 'cooldownIncreased'];

// The holder's passive, when it has a quest.
const questPassiveOf = (unit) => (unit?.state?.statuses || []).find((status) =>
    status?.metadata?.passive === true && status?.metadata?.awakening?.statusId && isActive(status)) || null;
const questComplete = (unit, passive) => Boolean(passive) && (unit?.state?.statuses || []).some((status) =>
    status?.id === passive.metadata.awakening.statusId && isActive(status));

// Class names as the engine reads them: Energy is Chakra, and there is no Mental class (it is Strategic).
const classKey = (value) => {
    const key = String(value || '').trim().toLowerCase();
    return key === 'energy' ? 'chakra' : key === 'mental' ? 'strategic' : key;
};
const classesMatch = (wanted, classes) => !Array.isArray(wanted) || !wanted.length ||
    wanted.some((entry) => (Array.isArray(classes) ? classes : []).some((cls) => classKey(cls) === classKey(entry)));

const isActive = (status) => Boolean(status) && (Number(status.remainingTurns) || 0) > 0;
// Which turn of the match it is: the number of turns both players have ended so far.
const turnKey = (match) => Object.values(match?.economy?.turnCounts || {})
    .reduce((sum, count) => sum + (Number(count) || 0), 0);
const rulesOf = (status) => (Array.isArray(status?.metadata?.rules) ? status.metadata.rules : []);

const createRuleRunner = (api) => {
    const { applyTriggeredEffectsFromStatus, applyStatus, ensureUnitStateShape, refreshDerivedStatusTooltips } = api;
    // The engine's own test of whether a status is in force (some only work under a condition,
    // e.g. while the owner has destructible defense); turns left when no test is given.
    const inForce = (status, unit) => (typeof api.isStatusActive === 'function' ? api.isStatusActive(status, unit) : isActive(status));

    // ---------------------------------------------------------------- who is who
    // "owner" holds the status; "caster" placed it; "oppositeEnemy" stands across from the owner.
    const resolve = (ctx, on = 'owner') => {
        const { match } = ctx;
        if (on === 'caster') {
            // A passive has no caster of its own: its owner stands in.
            const username = ctx.status?.sourceUsername || ctx.username;
            const slot = ctx.status?.sourceUsername ? ctx.status?.sourceSlot : ctx.slot;
            const unit = username && Number.isInteger(slot) ? match?.board?.[username]?.[slot] : null;
            return unit ? { username, slot, unit } : null;
        }
        if (on === 'attacker') {
            const username = ctx.info?.attackerUsername;
            const slot = ctx.info?.attackerSlot;
            const unit = username && Number.isInteger(slot) ? match?.board?.[username]?.[slot] : null;
            return unit ? { username, slot, unit } : null;
        }
        if (on === 'oppositeEnemy') {
            const enemy = Object.keys(match?.board || {}).find((username) => username !== ctx.username);
            const unit = enemy ? match.board[enemy]?.[ctx.slot] : null;
            return unit ? { username: enemy, slot: ctx.slot, unit } : null;
        }
        if (on === 'randomEnemy') {
            const enemy = Object.keys(match?.board || {}).find((username) => username !== ctx.username);
            const living = (match?.board?.[enemy] || [])
                .map((unit, slot) => ({ username: enemy, slot, unit }))
                .filter((entry) => entry.unit && entry.unit.alive !== false);
            return living.length ? living[Math.floor(Math.random() * living.length)] : null;
        }
        return ctx.unit ? { username: ctx.username, slot: ctx.slot, unit: ctx.unit } : null;
    };
    // Everyone an action lands on: "allies" (the owner's living team) and "enemies" (every living
    // enemy) are groups; every other target is one character.
    const GROUPS = ['allies', 'otherAllies', 'enemies'];
    const resolveAll = (ctx, on = 'owner') => {
        if (!GROUPS.includes(on)) {
            const one = resolve(ctx, on);
            return one ? [one] : [];
        }
        const username = on === 'enemies' ? Object.keys(ctx.match?.board || {}).find((name) => name !== ctx.username)
            : ctx.username;
        return (ctx.match?.board?.[username] || [])
            .map((unit, slot) => ({ username, slot, unit }))
            .filter((entry) => entry.unit && entry.unit.alive !== false)
            .filter((entry) => on !== 'otherAllies' || entry.slot !== ctx.slot);
    };
    const findStatus = (unit, statusId) => (unit?.state?.statuses || [])
        .find((status) => status?.id === statusId && isActive(status)) || null;
    // A counter lives on this rule's status unless the check or action names another status.
    const counterStatus = (ctx, spec) => {
        if (!spec?.statusId) return ctx.status;
        return findStatus(resolve(ctx, spec.on)?.unit, spec.statusId);
    };

    // ---------------------------------------------------------------- checks ("if")
    const passes = (ctx, check) => {
        if (!check || typeof check !== 'object') return true;
        if (check.has) return Boolean(findStatus(resolve(ctx, check.on)?.unit, check.has));
        if (check.lacks) return !findStatus(resolve(ctx, check.on)?.unit, check.lacks);
        if (check.counter) {
            const value = Number(counterStatus(ctx, check)?.metadata?.[check.counter]) || 0;
            if (check.atLeast !== undefined && value < Number(check.atLeast)) return false;
            if (check.atMost !== undefined && value > Number(check.atMost)) return false;
            return true;
        }
        // { quest: 'complete' | 'incomplete' | 'progress', atLeast?, atMost? } on the holder (or `on`).
        if (check.quest) {
            const unit = resolve(ctx, check.on)?.unit;
            const passive = questPassiveOf(unit);
            if (!passive) return check.quest === 'incomplete';
            const done = questComplete(unit, passive);
            if (check.quest === 'complete') return done;
            if (check.quest === 'incomplete') return !done;
            const value = done ? Number(passive.metadata.awakening.progressGoal) || 0
                : Number(passive.metadata.awakeningProgress) || 0;
            if (check.atLeast !== undefined && value < Number(check.atLeast)) return false;
            if (check.atMost !== undefined && value > Number(check.atMost)) return false;
            return true;
        }
        return true;
    };

    // Adds to the holder's quest progress and completes the quest at its goal.
    const addQuestProgress = (ctx, action, target) => {
        const passive = questPassiveOf(target.unit);
        if (!passive || questComplete(target.unit, passive)) return;
        const goal = Math.max(0, Number(passive.metadata.awakening.progressGoal) || 0);
        if (!goal) return;
        const each = Number(action.amount ?? 1) || 0;
        const times = action.perEventAmount ? Math.max(0, Number(ctx.info?.amount) || 0) : 1;
        const before = Math.max(0, Number(passive.metadata.awakeningProgress) || 0);
        const next = Math.max(0, Math.min(goal, before + each * times));
        passive.metadata = { ...passive.metadata, awakeningProgress: next };
        refreshTooltip(target.unit.state, passive);
        if (next >= goal && typeof api.completeQuest === 'function') {
            api.completeQuest({ match: ctx.match, username: target.username, slot: target.slot, passive });
        }
    };

    // ---------------------------------------------------------------- actions ("do")
    const refreshTooltip = (state, status) => {
        if (typeof status?.metadata?.tooltipTextTemplate === 'string' && status.metadata.tooltipTextTemplate) {
            status.metadata.tooltipText = status.metadata.tooltipTextTemplate.replace(
                /\{(\w+)\}/g, (match, key) => String(status.metadata[key] ?? 0));
        }
        if (state && typeof refreshDerivedStatusTooltips === 'function') refreshDerivedStatusTooltips(state);
    };
    const addToCounter = (ctx, action) => {
        const amount = Number(action.amount ?? 1) || 0;
        let status = counterStatus(ctx, action);
        const holder = resolve(ctx, action.on);
        if (!status && action.statusId && action.create && holder) {
            // First use: create the counter's status, starting at 0.
            const state = ensureUnitStateShape(holder.unit);
            applyStatus({
                targetState: state, statusId: action.statusId, duration: Number(action.create.duration) || 99,
                sourceSkillId: ctx.status?.sourceSkillId || null,
                sourceUsername: holder.username, sourceSlot: holder.slot,
                metadata: { ...(action.create.metadata || {}), [action.counter]: 0 }, fresh: false,
            });
            status = findStatus(holder.unit, action.statusId);
        }
        if (!status) return;
        const max = action.max === undefined ? Infinity : Number(action.max);
        const min = action.min === undefined ? 0 : Number(action.min);
        const next = (Number(status.metadata?.[action.counter]) || 0) + amount;
        status.metadata = { ...(status.metadata || {}), [action.counter]: Math.max(min, Math.min(max, next)) };
        refreshTooltip(holder?.unit?.state, status);
    };
    const runAction = (ctx, action) => {
        if (!action || typeof action !== 'object') return;
        if (action.type === 'add_counter') return addToCounter(ctx, action);
        if (GROUPS.includes(action.on)) {
            resolveAll(ctx, action.on).forEach((entry) => runActionOn(ctx, action, entry));
            return;
        }
        const target = resolve(ctx, action.on);
        if (!target) return;
        runActionOn(ctx, action, target);
    };
    const runActionOn = (ctx, action, target) => {
        const state = ensureUnitStateShape(target.unit);
        if (action.type === 'clear_cooldown') {
            (Array.isArray(action.skillIds) ? action.skillIds : []).forEach((skillId) => {
                if (typeof skillId !== 'string') return;
                // The skill may be the one being used right now: its cooldown is set after its
                // effects, so the engine applies this reset again once that has happened.
                if (typeof api.deferCooldownClear === 'function') api.deferCooldownClear({ state, skillId });
                if (state.cooldowns) delete state.cooldowns[skillId];
            });
            return;
        }
        if (action.type === 'grant_skill_use') {
            // One more use of a skill that has a limited number of uses.
            if (typeof action.skillId !== 'string' || !action.skillId) return;
            state.bonusSkillUses = state.bonusSkillUses || {};
            state.bonusSkillUses[action.skillId] = Math.max(0, Number(state.bonusSkillUses[action.skillId]) || 0) +
                Math.max(0, Number(action.amount ?? 1) || 0);
            return;
        }
        if (action.type === 'quest_progress') {
            addQuestProgress(ctx, action, target);
            return;
        }
        if (action.type === 'adjust_cooldown') {
            const amount = Math.round(Number(action.amount) || 0);
            if (!amount) return;
            state.cooldowns = state.cooldowns || {};
            const ids = Array.isArray(action.skillIds) && action.skillIds.length
                ? action.skillIds.filter((id) => typeof id === 'string' && id)
                : Object.keys(state.cooldowns).filter((id) => Number(state.cooldowns[id]) > 0);
            ids.forEach((skillId) => {
                const next = Math.max(0, (Number(state.cooldowns[skillId]) || 0) + amount);
                if (next > 0) state.cooldowns[skillId] = next; else delete state.cooldowns[skillId];
            });
            return;
        }
        if (action.type === 'remove_status') {
            const before = state.statuses.length;
            state.statuses = state.statuses.filter((status) => status?.id !== action.statusId);
            if (state.statuses.length !== before) refreshTooltip(state, null);
            return;
        }
        // Everything else is an ordinary effect, run by the engine exactly as a status effect is.
        // Damage and healing need a living target; chakra still reaches a fallen unit's team.
        if (target.unit.alive === false && ['damage', 'heal', 'health_steal_damage', 'cleanse_statuses'].includes(action.type)) return;
        const { on, ...effect } = action;
        // "When the holder or an ally uses a skill" happens during the holder's own turn. A status it
        // places on that team lasts through the enemy's next turn, as a status from a skill does.
        if (effect.type === 'apply_status' && effect.fresh === undefined &&
            ctx.info?.event === 'teamUsesSkill' && target.username === ctx.info.actorUsername) {
            effect.fresh = true;
        }
        // A passive has no caster of its own: its owner is the one acting.
        const acting = ctx.status?.sourceUsername ? ctx.status
            : { ...(ctx.status || {}), sourceUsername: ctx.username, sourceSlot: ctx.slot };
        applyTriggeredEffectsFromStatus({
            effects: [effect], match: ctx.match, status: acting,
            targetUnit: target.unit, targetState: state, targetUsername: target.username, targetSlot: target.slot,
            pendingStatuses: target.unit === ctx.unit ? ctx.pendingStatuses || null : null,
        });
    };

    // ---------------------------------------------------------------- matching ("when")
    const matchesWhen = (ctx, when, info) => {
        if (!when || when.event !== info.event) return false;
        switch (info.event) {
            case 'turnEnds': {
                if (when.whose === 'enemy') return Boolean(info.endingUsername) && info.endingUsername !== ctx.username;
                const whose = when.whose === 'caster' ? ctx.status?.sourceUsername : ctx.username;
                return Boolean(whose) && whose === info.endingUsername;
            }
            case 'teamUsesSkill': {
                if (info.actorUsername !== ctx.username) return false;
                if (when.alliesOnly && info.actorSlot === ctx.slot) return false;
                const part = String(when.nameIncludes || '').trim().toLowerCase();
                if (part && !String(info.skillName || '').toLowerCase().includes(part)) return false;
                if (!classesMatch(when.classesAny, info.classes)) return false;
                if (when.harmfulOnly && !info.harmful) return false;
                return true;
            }
            case 'statusEnds':
                return !Array.isArray(when.reasons) || when.reasons.includes(info.reason);
            case 'counterSucceeds':
            case 'trapSprung':
            case 'reflectSucceeds':
            case 'becomesInvulnerable':
            case 'chakraRemoved':
            case 'cooldownIncreased': {
                // Who did it: info.actorUsername / info.actorSlot (the counter's owner, the unit that
                // turned invulnerable, the unit whose effect removed chakra or raised a cooldown).
                if (info.actorUsername !== ctx.username) return false;
                if ((when.whose || 'owner') !== 'team' && info.actorSlot !== ctx.slot) return false;
                if (!classesMatch(when.classesAny, info.classes)) return false;
                if (info.event === 'chakraRemoved' && when.stolenOnly && !info.stolen) return false;
                return true;
            }
            case 'damaged': {
                if (!classesMatch(when.classesAny, info.classes)) return false;
                if (when.fromEnemyOnly && !(info.attackerUsername && info.attackerUsername !== ctx.username)) return false;
                // An ally's hit: someone on the holder's team other than the holder (not self-damage).
                if (when.fromAllyOnly && !(info.attackerUsername === ctx.username &&
                    Number.isInteger(info.attackerSlot) && info.attackerSlot !== ctx.slot)) return false;
                return true;
            }
            case 'healthBelow': {
                const below = Number(when.below) || 0;
                if (below <= 0) return false;
                if (when.who === 'owner') return (Number(ctx.unit?.hp) || 0) < below;
                const team = ctx.match?.board?.[ctx.username] || [];
                return team.some((ally, allySlot) => allySlot !== ctx.slot && ally && Number(ally.hp) < below);
            }
            case 'ownerUsesSkill':
            case 'enemySkillOnOwner':
            case 'ownerKills': {
                if (Array.isArray(when.skillIds) && when.skillIds.length && !when.skillIds.includes(info.skillId)) return false;
                if (!classesMatch(when.classesAny, info.classes)) return false;
                if (when.harmfulOnly && !info.harmful) return false;
                if (info.event === 'enemySkillOnOwner' && Boolean(when.damagingOnly) !== Boolean(info.damagingPass)) return false;
                if (info.event === 'ownerKills') {
                    const relation = when.relation || 'any';
                    if (relation !== 'any' && relation !== info.relation) return false;
                }
                return true;
            }
            case 'skillCountered': {
                if (Array.isArray(when.skillIds) && when.skillIds.length && !when.skillIds.includes(info.skillId)) return false;
                if (!classesMatch(when.classesAny, info.classes)) return false;
                // A passive has no caster of its own: its owner stands in.
                const casterUsername = ctx.status?.sourceUsername || ctx.username;
                const casterSlot = ctx.status?.sourceUsername ? ctx.status?.sourceSlot : ctx.slot;
                return when.whose === 'caster'
                    ? info.counteredUsername === casterUsername && info.counteredSlot === casterSlot
                    : info.counteredUsername === ctx.username && info.counteredSlot === ctx.slot;
            }
            case 'unitDies': {
                const isOwner = info.dyingUsername === ctx.username && info.dyingSlot === ctx.slot;
                const who = when.who || 'owner';
                if (who === 'owner') return isOwner;
                if (isOwner) return false;
                return who === 'ally' ? info.dyingUsername === ctx.username : info.dyingUsername !== ctx.username;
            }
            default:
                return true;
        }
    };

    // Runs one status's rules for one event. Returns true if any rule fired.
    const fireStatus = ({ match, event, username, slot, status, info = {}, pendingStatuses = null }) => {
        const rules = rulesOf(status);
        if (!rules.length || !match) return false;
        const unit = match.board?.[username]?.[slot];
        if (!unit) return false;
        // A status does nothing at the end of the turn it was placed (as every status works today).
        if (event === 'turnEnds' && status.fresh) return false;
        match.ruleChainDepth = Number(match.ruleChainDepth) || 0;
        if (match.ruleChainDepth >= MAX_RULE_CHAIN) return false;
        match.ruleChainDepth += 1;
        let fired = false;
        try {
            const eventInfo = { ...info, event };
            const ctx = { match, username, slot, unit, status, pendingStatuses, info: eventInfo };
            rules.forEach((rule, index) => {
                if (!matchesWhen(ctx, rule?.when, eventInfo)) return;
                // A rule marked "once" fires only the first time in the match.
                const firedOnce = Array.isArray(status.metadata?._rulesFiredOnce) ? status.metadata._rulesFiredOnce : [];
                if (rule.once && firedOnce.includes(index)) return;
                // limit: { perTurn, total }, counted per rule on this status.
                const limit = rule.limit && typeof rule.limit === 'object' ? rule.limit : null;
                const counts = status.metadata?._ruleFireCounts?.[index] || { turn: null, inTurn: 0, total: 0 };
                const turn = turnKey(match);
                const inTurn = counts.turn === turn ? counts.inTurn : 0;
                if (limit && Number(limit.perTurn) > 0 && inTurn >= Number(limit.perTurn)) return;
                if (limit && Number(limit.total) > 0 && counts.total >= Number(limit.total)) return;
                if (!(Array.isArray(rule.if) ? rule.if : []).every((check) => passes(ctx, check))) return;
                // A rule with a chance fires only that percent of the time.
                const chance = Number(rule.chance);
                if (rule.chance !== undefined && Number.isFinite(chance) && chance < 100 && !(Math.random() * 100 < chance)) return;
                if (rule.once) status.metadata = { ...(status.metadata || {}), _rulesFiredOnce: [...firedOnce, index] };
                if (limit) {
                    status.metadata = { ...(status.metadata || {}), _ruleFireCounts: {
                        ...(status.metadata?._ruleFireCounts || {}),
                        [index]: { turn, inTurn: inTurn + 1, total: counts.total + 1 },
                    } };
                }
                fired = true;
                (Array.isArray(rule.do) ? rule.do : []).forEach((action) => runAction(ctx, action));
            });
        } finally {
            match.ruleChainDepth -= 1;
        }
        return fired;
    };

    // Runs an event for every status with rules on the board (or on one team).
    const fireBoard = ({ match, event, info = {}, usernames = null }) => {
        Object.entries(match?.board || {}).forEach(([username, units]) => {
            if (Array.isArray(usernames) && !usernames.includes(username)) return;
            (Array.isArray(units) ? units : []).forEach((unit, slot) => {
                if (!unit || unit.alive === false) return;
                // A copy of the list: rules may add or remove statuses while they run.
                [...(unit.state?.statuses || [])].forEach((status) => {
                    if (!inForce(status, unit) || !rulesOf(status).length) return;
                    fireStatus({ match, event, username, slot, status, info });
                });
            });
        });
    };

    // Adds to a counter from a skill effect ({ type: 'add_counter', ... }), with the skill's user
    // as the owner of the counter's status.
    const addCounterFromSkill = ({ match, username, slot, effect, sourceSkillId = null }) => {
        const unit = match?.board?.[username]?.[slot];
        if (!unit) return;
        addToCounter({ match, username, slot, unit, status: { sourceSkillId } }, { ...effect, on: effect.on || 'owner' });
    };

    // Runs an event for every status with rules on one unit (alive or, for its death, just fallen).
    const fireUnit = ({ match, event, username, slot, info = {}, pendingStatuses = null }) => {
        const unit = match?.board?.[username]?.[slot];
        if (!unit) return;
        [...(unit.state?.statuses || [])].forEach((status) => {
            if (!inForce(status, unit) || !rulesOf(status).length) return;
            fireStatus({ match, event, username, slot, status, info, pendingStatuses });
        });
    };

    return { fireStatus, fireBoard, fireUnit, addCounterFromSkill };
};

const hasRules = (status) => rulesOf(status).length > 0;

module.exports = { createRuleRunner, hasRules, MAX_RULE_CHAIN, RULE_EVENTS, RULE_ACTIONS, SUCCESS_EVENTS };
