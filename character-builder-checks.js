// Character Builder checks: reads a character the way the battle engine will and explains, in
// plain words, anything that would not work. Shared by the ACP Character Editor (live, as admins
// edit) and the server (when a character is saved). It never changes the character.
//
// checkCharacter(character, { catalog, roster }) -> [{ level: 'error' | 'warning', where, message }]
// "error" means the engine will ignore or misread something; "warning" means it works but is
// probably not what was meant.
(function (root, factory) {
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.CharacterBuilderChecks = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';

    const CHARACTER_KEYS = ['id', 'characterId', 'name', 'facePicture', 'characterdeescription', 'skills', 'passive',
        'tags', 'startStatuses', 'requiredMissionId', 'retired', 'arc', 'maxHealth'];
    const SKILL_KEYS_ALWAYS = ['id'];
    const EFFECT_KEYS_ALWAYS = ['type', 'metadata'];
    const STATUS_SPEC_KEYS = ['statusId', 'duration', 'fresh', 'metadata', 'scope', 'type'];
    // Settings the engine sets on statuses itself; harmless if present in data.
    const RUNTIME_STATUS_KEYS = ['passive', 'stacks', 'stackable', 'maxStacks'];
    // Character Rules: how rules are read and checked (character-rules-vocab.js).
    const RulesVocab = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
        ? require('./character-rules-vocab') : (globalThis.CharacterRulesVocab || null);
    // Every rules list in a character (on its statuses and its passive).
    function rulesIn(value, out = []) {
        if (!value || typeof value !== 'object') return out;
        if (Array.isArray(value)) { value.forEach((entry) => rulesIn(entry, out)); return out; }
        Object.entries(value).forEach(([key, entry]) => {
            if (key === 'rules' && Array.isArray(entry)) out.push(...entry);
            rulesIn(entry, out);
        });
        return out;
    }

    function checkCharacter(character, options) {
        const catalog = (options && options.catalog) || {};
        const roster = (options && options.roster) || [];
        const issues = [];
        const add = (level, where, message) => issues.push({ level, where, message });
        if (!character || typeof character !== 'object') return [{ level: 'error', where: 'Character', message: 'There is no character to check.' }];

        const effectTypes = catalog.effectTypes || {};
        const effectSettings = catalog.effectSettings || {};
        const statusSettings = catalog.statusSettings || {};
        const skillFields = catalog.skillFields || {};
        const conditionChecks = catalog.conditionChecks || {};
        const conditionOutcomes = catalog.conditionOutcomes || {};
        const passiveFields = catalog.passiveFields || {};
        const questFields = catalog.questFields || {};
        const vocab = catalog.vocabulary || {};
        const scopeIds = new Set((vocab.EFFECT_SCOPES || []).map((entry) => entry.id));
        const targetIds = new Set((vocab.SKILL_TARGETS || []).map((entry) => entry.id));
        const classIds = new Set((vocab.SKILL_CLASSES || []).map((entry) => entry.id.toLowerCase()).concat(['energy']));
        const ignoredSkillFields = new Set(catalog.ignoredSkillFields || []);
        const triggeredTypes = Object.keys(effectTypes).filter((type) => effectTypes[type].triggered);
        const labelOfType = (type) => (effectTypes[type] && effectTypes[type].label) || type;
        const labelOfSetting = (key) => (statusSettings[key] && statusSettings[key].label) ||
            (effectSettings[key] && effectSettings[key].label) || key;

        // ------------------------------------------------------------ references
        const ownSkillIds = new Set((character.skills || []).map((skill) => skill && skill.id).filter(Boolean));
        const rosterSkillIds = new Set();
        const rosterCharacterIds = new Set();
        roster.forEach((entry) => {
            if (!entry) return;
            rosterCharacterIds.add(entry.characterId);
            (entry.skills || []).forEach((skill) => skill && skill.id && rosterSkillIds.add(skill.id));
        });
        const producedHere = new Set(catalog.builtInStatusIds || ['invulnerable', 'stunned']);
        const statusRefs = [];
        const skillRefs = [];
        // Counters any rule in this character uses: their values are expected on statuses.
        const ruleCounters = new Set(RulesVocab ? RulesVocab.counterNamesIn(rulesIn(character)) : []);
        const statusNameOf = (id) => String(id || '').replace(/_/g, ' ');
        const skillNameOf = (id) => ((character.skills || []).find((skill) => skill && skill.id === id) || {}).name || id;
        const checkRulesAt = (rules, where, isPassive) => {
            if (!RulesVocab) return;
            RulesVocab.checkRules(rules, { statusName: statusNameOf, skillName: skillNameOf, isPassive,
                hasQuest: Number(character.passive && character.passive.awakening && character.passive.awakening.progressGoal) > 0 })
                .forEach((problem) => add(problem.level, where, problem.message));
            // These rules themselves, and any rules nested in the statuses they apply.
            rulesIn({ rules }).forEach((rule) => (Array.isArray(rule && rule.do) ? rule.do : []).forEach((action) => {
                if (!action) return;
                if (action.type === 'apply_status' && action.statusId) produce(action.statusId);
                if (action.type === 'remove_status' && action.statusId) referStatus(action.statusId, where);
                if (action.type === 'grant_skill_use' && action.skillId) referSkill(action.skillId, where);
                (action.skillIds || []).forEach((id) => referSkill(id, where));
            }));
        };
        const produce = (statusId) => { if (typeof statusId === 'string' && statusId) producedHere.add(statusId); };
        const referStatus = (statusId, where) => { if (typeof statusId === 'string' && statusId) statusRefs.push({ statusId, where }); };
        const referSkill = (skillId, where) => { if (typeof skillId === 'string' && skillId) skillRefs.push({ skillId, where }); };
        if (character.passive && character.passive.name) {
            produce(`${character.characterId || ''}_${character.passive.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''));
        }

        // ------------------------------------------------------------ value kinds
        // Checks one value against the catalog kind it should have, recording references.
        function checkKind(kind, value, where, field) {
            if (value === undefined || value === null) return;
            switch (kind) {
                case 'statusId':
                    if (field && field.defines) produce(value); else referStatus(value, where);
                    break;
                case 'statusIds':
                    (Array.isArray(value) ? value : []).forEach((id) => referStatus(id, where));
                    break;
                case 'skillId':
                    referSkill(value, where);
                    break;
                case 'skillIds':
                    (Array.isArray(value) ? value : []).forEach((id) => referSkill(id, where));
                    break;
                case 'skillMap': case 'skillCostMap': case 'skillTargetMap':
                    if (value && typeof value === 'object') Object.keys(value).forEach((id) => referSkill(id, where));
                    break;
                case 'skillSwapMap':
                    if (value && typeof value === 'object') {
                        Object.entries(value).forEach(([from, to]) => {
                            referSkill(from, where);
                            referSkill(to, where);
                            const target = (character.skills || []).find((skill) => skill && skill.id === to);
                            if (target && !target.hiddenFromSelectionViewer) {
                                add('warning', where, `"${target.name || to}" is swapped in by a status but isn't marked as an alternate skill, so players will also see it as a normal skill.`);
                            }
                        });
                    }
                    break;
                case 'classes':
                    (Array.isArray(value) ? value : []).forEach((name) => {
                        const id = String(name || '').trim().toLowerCase();
                        if (id && !id.endsWith('*') && !classIds.has(id)) add('warning', where, `"${name}" isn't a class the engine knows, so class checks will never match it.`);
                    });
                    break;
                case 'classMap':
                    if (value && typeof value === 'object') checkKind('classes', Object.keys(value), where);
                    break;
                case 'characterId':
                    if (typeof value === 'string' && value && !rosterCharacterIds.has(value) && value !== character.characterId) {
                        add('warning', where, `There's no character with the id "${value}".`);
                    }
                    break;
                case 'characterIds':
                    (Array.isArray(value) ? value : []).forEach((id) => checkKind('characterId', id, where));
                    break;
                case 'effects':
                    (Array.isArray(value) ? value : []).forEach((effect, index) =>
                        checkEffect(effect, `${where} › effect ${index + 1}`, { triggered: true }));
                    break;
                case 'status':
                    checkStatusSpec(value, where);
                    break;
                case 'statusList':
                    (Array.isArray(value) ? value : []).forEach((spec, index) => checkStatusSpec(spec, `${where} ${index + 1}`));
                    break;
                case 'statusSettings':
                    checkStatusSettings(value, where);
                    break;
                case 'object':
                    if (field && field.fields && value && typeof value === 'object') checkFields(field.fields, value, where);
                    break;
                case 'list':
                    if (field && field.item && Array.isArray(value)) value.forEach((entry, index) => checkFields(field.item, entry, `${where} ${index + 1}`));
                    break;
                case 'condition':
                    checkCondition(value, where);
                    break;
                default:
                    break;
            }
        }
        function checkFields(fields, value, where) {
            if (!value || typeof value !== 'object') return;
            Object.entries(fields).forEach(([key, field]) => {
                if (field.required && (value[key] === undefined || value[key] === null || value[key] === '')) {
                    add('error', where, `${field.label || key} is required.`);
                }
                checkKind(field.kind, value[key], `${where} › ${field.label || key}`, field);
            });
        }

        // ------------------------------------------------------------ conditions
        function checkCondition(condition, where) {
            if (!condition || typeof condition !== 'object') return;
            Object.entries(condition).forEach(([key, value]) => {
                if (key === 'all') {
                    (Array.isArray(value) ? value : []).forEach((entry, index) => checkCondition(entry, `${where} › part ${index + 1}`));
                    return;
                }
                if (key === 'statusMetadataAtLeast' || key === 'statusMetadataEquals') {
                    referStatus(value && value.statusId, where);
                    return;
                }
                if (key === 'sourceSkillUsesAtLeast' || key === 'sourceSkillUsesAtMost') {
                    referSkill(value && value.skillId, where);
                    return;
                }
                const check = conditionChecks[key] || conditionOutcomes[key];
                if (!check) {
                    add('error', where, `"${key}" isn't a condition the engine checks, so it is ignored.`);
                    return;
                }
                checkKind(check.kind, value, where, check);
            });
        }

        // ------------------------------------------------------------ statuses
        function checkStatusSpec(spec, where) {
            if (!spec || typeof spec !== 'object') return;
            if (!spec.statusId) add('error', where, 'The status needs a name (id).');
            produce(spec.statusId);
            if (spec.duration !== undefined && !(Number(spec.duration) >= 1)) add('error', where, 'The status needs at least 1 turn.');
            Object.keys(spec).forEach((key) => {
                if (!STATUS_SPEC_KEYS.includes(key)) add('warning', where, `"${key}" isn't read on a status here.`);
            });
            checkStatusSettings(spec.metadata, `${where} (${spec.statusId || 'status'})`, { statusId: spec.statusId });
        }
        function checkStatusSettings(metadata, where, place) {
            if (!metadata || typeof metadata !== 'object') return;
            checkSettingDetails(metadata, where, place && place.statusId);
            // A quest reward with a "completed" tooltip shows that on the passive instead of its own row.
            const visible = !metadata.hideTooltip && (metadata.helpful || metadata.harmful) && !(place && place.tooltipShownElsewhere);
            if (visible && !metadata.tooltipText && !metadata.tooltipTextTemplate) {
                add('warning', where, 'Players will see this status, but it has no tooltip.');
            }
            Object.entries(metadata).forEach(([key, value]) => {
                if (key === 'rules') { checkRulesAt(value, `${where} › Rules`, false); return; }
                if (ruleCounters.has(key)) return; // a counter the rules keep
                const setting = statusSettings[key];
                if (setting) {
                    checkKind(setting.kind, value, `${where} › ${setting.label}`, setting);
                    return;
                }
                if (RUNTIME_STATUS_KEYS.includes(key)) return;
                if (key === metadata.stackMetadataKey) return; // the counter's own value
                if (metadata.stackDerivedNumericKeys && Object.prototype.hasOwnProperty.call(metadata.stackDerivedNumericKeys, key)) return;
                if (effectSettings[key] && effectSettings[key].anyEffect && place && place.onEffect) return;
                if (effectSettings[key]) {
                    add('warning', where, `"${labelOfSetting(key)}" is a setting for damage effects; on a status it does nothing.`);
                    return;
                }
                add('warning', where, `"${key}" isn't a status setting the builder knows. The engine may not read it, so test it before going live.`);
            });
        }

        // ------------------------------------------------------------ effects
        function checkEffect(effect, where, context) {
            if (!effect || typeof effect !== 'object') {
                add('error', where, 'This effect is empty.');
                return;
            }
            const type = effect.type;
            const definition = effectTypes[type];
            if (!definition) {
                add('error', where, `"${type}" isn't an effect the engine knows, so it does nothing.`);
                return;
            }
            const label = `${where} (${definition.label})`;
            if (context.triggered && !definition.triggered) {
                add('error', label, `${definition.label} doesn't work inside a status's triggered effects. Only these do: ${triggeredTypes.map(labelOfType).join(', ')}.`);
            }
            if (effect.scope !== undefined && !scopeIds.has(effect.scope)) {
                add('error', label, `"${effect.scope}" isn't a recipient the engine knows; it would hit the chosen target instead.`);
            }
            const fields = definition.fields || {};
            Object.entries(fields).forEach(([key, field]) => {
                if (field.required && (effect[key] === undefined || effect[key] === null || effect[key] === '')) {
                    add('error', label, `${field.label} is required.`);
                }
                if (key !== 'scope' && key !== 'condition') checkKind(field.kind, effect[key], label, field);
            });
            if (effect.condition) checkCondition(effect.condition, `${label} › condition`);
            Object.keys(effect).forEach((key) => {
                if (EFFECT_KEYS_ALWAYS.includes(key) || fields[key]) return;
                if (key === 'scope') return; // harmless where the effect has a fixed recipient
                if (key === 'condition') {
                    add('error', label, `${definition.label} effects ignore conditions, so this always happens. Put the condition on a status or use a different effect.`);
                    return;
                }
                add('warning', label, `"${key}" isn't read on this kind of effect.`);
            });
            if (type === 'apply_status') {
                checkStatusSettings(effect.metadata, `${label} › ${effect.statusId || 'status'}`, { onEffect: true, statusId: effect.statusId });
                return;
            }
            // An effect run by a status ("the following turn: Kimimaro takes 30 damage") lands on
            // whoever has the status, which may be the user, so only a recipient written on it counts.
            const landsOnHolder = context && context.triggered && effect.scope === undefined;
            if (effect.metadata && effect.metadata.exactSelfDamage && !landsOnHolder && (effect.scope || 'target') !== 'self') {
                add('warning', label, '"Self-damage is exactly its amount" only changes damage the user deals to themself, and this damage lands on someone else.');
            }
            const allowed = Array.isArray(definition.settings) ? definition.settings : [];
            Object.entries(effect.metadata || {}).forEach(([key, value]) => {
                if (key === 'tooltipText' || key === 'tooltipTextTemplate') return;
                if (!allowed.includes(key) && !(effectSettings[key] && effectSettings[key].anyEffect)) {
                    add('warning', label, `"${labelOfSetting(key)}" does nothing on ${definition.label.toLowerCase()} effects.`);
                    return;
                }
                const setting = effectSettings[key];
                if (setting) checkKind(setting.kind, value, `${label} › ${setting.label}`, setting);
            });
        }

        // ------------------------------------------------------------ quests driven by events
        function checkQuestEvents(quest, where) {
            const goal = Number(quest.progressGoal) || 0;
            const events = quest.progressEvents;
            if (events !== undefined && !Array.isArray(events)) {
                add('error', `${where} › What adds progress`, 'What adds progress must be a list.');
                return;
            }
            if (Array.isArray(events) && events.length && !(goal > 0)) {
                add('error', where, 'The quest lists what adds progress, but has no progress goal, so progress never completes it.');
            }
            const rulesAddProgress = rulesIn(character.passive).some((rule) =>
                (Array.isArray(rule && rule.do) ? rule.do : []).some((action) => action && action.type === 'quest_progress'));
            if (goal > 0 && !(Array.isArray(events) && events.length) && !rulesAddProgress) {
                add('error', where, 'Nothing adds progress to this quest, so it can never be completed. Add something that counts.');
            }
            if (goal > 0 && Number(quest.startingProgress) >= goal) {
                add('warning', where, `The quest starts at ${quest.startingProgress} progress, which already reaches its goal of ${goal}, so it is complete from the start.`);
            }
            (Array.isArray(events) ? events : []).forEach((entry, index) => {
                const at = `${where} › What adds progress ${index + 1}`;
                if (!entry || !entry.when || typeof entry.when.event !== 'string') {
                    add('error', at, "This doesn't say what happens, so it never adds progress.");
                    return;
                }
                if (!(Number(entry.amount ?? 1) > 0)) add('warning', at, 'This adds no progress (its amount is 0 or less).');
                // Each entry runs as a rule on the passive, so it is checked as one.
                checkRulesAt([{ when: entry.when, ...(entry.if ? { if: entry.if } : {}), ...(entry.limit ? { limit: entry.limit } : {}),
                    do: [{ type: 'quest_progress', amount: entry.amount ?? 1, ...(entry.perEventAmount ? { perEventAmount: true } : {}) }] }], at, true);
            });
        }

        // ------------------------------------------------------------ settings that need a closer look
        // Skill swaps. The engine follows a chain of swaps (A becomes B, B becomes C: A ends as C) and
        // stops when it comes back round, so a loop of swaps ends where it started and does nothing.
        // Every swap on the character is collected, since any of them could be in force together.
        const swapEdges = [];
        function checkSwaps(map, where) {
            if (!map || typeof map !== 'object') return;
            Object.entries(map).forEach(([from, to]) => {
                if (from === to) add('warning', where, `"${skillNameOf(from)}" is swapped into itself, so nothing changes.`);
                else swapEdges.push({ from, to, where });
            });
        }
        function checkSwapLoops() {
            const next = new Map();
            swapEdges.forEach((edge) => { if (!next.has(edge.from)) next.set(edge.from, []); next.get(edge.from).push(edge); });
            const reported = new Set();
            swapEdges.forEach((start) => {
                // Walk every path from this swap; a path that reaches its own start again is a loop.
                const stack = [[start]];
                while (stack.length) {
                    const path = stack.pop();
                    const last = path[path.length - 1];
                    if (last.to === start.from) {
                        const names = path.map((edge) => skillNameOf(edge.from));
                        const key = [...names].sort().join('|');
                        if (!reported.has(key)) {
                            reported.add(key);
                            const back = names.length === 2
                                ? ` To turn "${names[1]}" back into "${names[0]}", replace its "becomes" line with "Remove a status": the status that turned "${names[0]}" into "${names[1]}", from the user.`
                                : '';
                            add('warning', start.where, `${names.map((name) => `"${name}"`).join(' and ')} swap into each other. If those swaps are in force together, the skill slot gets stuck.${back}`);
                        }
                        continue;
                    }
                    if (path.length > 8) continue;
                    (next.get(last.to) || []).forEach((edge) => { if (!path.includes(edge)) stack.push([...path, edge]); });
                }
            });
        }
        const SKILL_LIST_SETTINGS = ['skillDamageBonuses', 'randomCostReductionForSkillIds', 'randomCostIncreaseForSkillIds',
            'ignoreInvulnerabilityForSkillIds', 'ignoreDamageReductionForSkillIds', 'ignoreDestructibleDefenseForSkillIds'];
        function checkSettingDetails(metadata, where, statusId) {
            if (!metadata || typeof metadata !== 'object') return;
            if (metadata.skillReplacements) checkSwaps(metadata.skillReplacements, where);
            SKILL_LIST_SETTINGS.forEach((key) => {
                const value = metadata[key];
                if (value === undefined) return;
                const empty = Array.isArray(value) ? !value.length : !(value && typeof value === 'object' && Object.keys(value).length);
                if (empty) add('warning', where, `"${labelOfSetting(key)}" names no skills yet, so it changes nothing.`);
            });
            if (metadata.cannotUseSkillIndices !== undefined) {
                const slots = metadata.cannotUseSkillIndices;
                if (!Array.isArray(slots) || slots.some((slot) => !Number.isInteger(Number(slot)) || Number(slot) < 0 || Number(slot) > 3)) {
                    add('error', where, "Locked skills must be skill positions 1 to 4; others don't exist and are ignored.");
                } else if (!slots.length) add('warning', where, 'This locks no skills yet, so it changes nothing.');
            }
            // (Cost cuts larger than a skill's random cost need no check: the engine stops costs at 0,
            // and a cut can deliberately cancel an enemy's cost increase.)
            if (typeof metadata.endsWithCasterStatusId === 'string' && metadata.endsWithCasterStatusId === statusId) {
                add('error', where, 'This status is set to end when it itself ends, so it does nothing extra. Pick another status.');
            }
            if (typeof metadata.endsWithOwnerStatusId === 'string' && metadata.endsWithOwnerStatusId === statusId) {
                add('error', where, 'This status is set to end when it itself ends, so it does nothing extra. Pick another status.');
            }
            // A rule that re-applies its own status when it is applied would loop until the safety stop.
            (Array.isArray(metadata.rules) ? metadata.rules : []).forEach((rule, index) => {
                if (rule && rule.when && rule.when.event === 'statusApplied' && (rule.do || []).some((action) =>
                    action && action.type === 'apply_status' && action.statusId === statusId)) {
                    add('warning', `${where} › Rules`, `Rule ${index + 1} applies this status again every time it is applied, which loops until the engine's safety stop. Use "Refresh" settings or a different status.`);
                }
            });
        }
        // Statuses from an Action or Control skill need that ongoing class, or they won't end with their user.
        function checkOngoingClass(skill, where) {
            const classes = (skill.classes || []).map((entry) => String(entry).trim().toLowerCase());
            const expected = classes.includes('action') ? 'action' : classes.includes('control') ? 'control' : null;
            if (!expected) return;
            (skill.effects || []).forEach((effect, index) => {
                if (!effect || effect.type !== 'apply_status' || !effect.metadata) return;
                if (!((Number(effect.duration) || 0) >= 1 || effect.metadata.infiniteDuration)) return;
                if (effect.metadata.ongoingClass === expected) return;
                add('warning', `${where} › effect ${index + 1}`, `This is a${expected === 'action' ? 'n Action' : ' Control'} skill, but "${statusNameOf(effect.statusId)}" isn't marked as ${expected}, so it won't end when ${expected === 'control' ? 'its user dies, is stunned, or the target becomes invulnerable' : 'its user dies'}. Saving in the editor fills this in.`);
            });
        }

        // ------------------------------------------------------------ skills
        (character.skills || []).forEach((skill, index) => {
            const where = `Skill ${index + 1}${skill && skill.name ? ` (${skill.name})` : ''}`;
            if (!skill || typeof skill !== 'object') return;
            if (skill.target && !targetIds.has(skill.target)) add('error', where, `"${skill.target}" isn't a target the engine knows.`);
            Object.keys(skill).forEach((key) => {
                if (SKILL_KEYS_ALWAYS.includes(key) || ignoredSkillFields.has(key)) return;
                const field = skillFields[key];
                if (!field) {
                    add('warning', where, `"${key}" isn't a skill rule the engine reads.`);
                    return;
                }
                if (key === 'effects') return;
                if (key === 'targetCondition' || key === 'actorCondition') {
                    checkCondition(skill[key], `${where} › ${field.label}`);
                    return;
                }
                checkKind(field.kind, skill[key], `${where} › ${field.label}`, field);
            });
            (skill.effects || []).forEach((effect, effectIndex) => checkEffect(effect, `${where} › effect ${effectIndex + 1}`, { triggered: false }));
            checkOngoingClass(skill, where);
            checkDescription(skill, where);
        });

        // A description that never mentions a damage or heal amount the skill deals is likely stale.
        function checkDescription(skill, where) {
            const text = String(skill.skilldescription || '');
            if (!text) {
                add('warning', where, 'The skill has no description.');
                return;
            }
            (skill.effects || []).forEach((effect) => {
                if (!effect || !['damage', 'heal', 'health_steal_damage'].includes(effect.type)) return;
                if (effect.condition) return; // situational amounts are often described in words
                const amount = Number(effect.amount);
                if (amount > 0 && !new RegExp(`\\b${amount}\\b`).test(text)) {
                    add('warning', where, `The description never mentions ${amount}, but the skill ${effect.type === 'heal' ? 'heals' : 'deals'} ${amount}. Check it still matches.`);
                }
            });
        }

        // ------------------------------------------------------------ health
        const wholeNumber = (value) => Number.isInteger(Number(value)) && Number(value) >= 1;
        if (character.maxHealth !== undefined && (!wholeNumber(character.maxHealth) || Number(character.maxHealth) > 999)) {
            add('error', 'Character › Maximum health', 'Maximum health must be a whole number from 1 to 999. Leave it blank for 100.');
        }
        const startingHealth = character.passive && character.passive.startingHealth;
        if (startingHealth !== undefined && startingHealth !== null) {
            const maxHealth = wholeNumber(character.maxHealth) ? Number(character.maxHealth) : 100;
            if (!wholeNumber(startingHealth)) {
                add('error', `Passive (${character.passive.name || 'unnamed'}) › Starting health`, 'Starting health must be a whole number of at least 1. Leave it blank to start at full health.');
            } else if (Number(startingHealth) >= maxHealth) {
                add('warning', `Passive (${character.passive.name || 'unnamed'}) › Starting health`, `Starting health (${startingHealth}) isn't below maximum health (${maxHealth}), so the character simply starts at full health.`);
            }
        }

        // ------------------------------------------------------------ passive and starting statuses
        if (character.passive && typeof character.passive === 'object') {
            const passive = character.passive;
            const counterNames = [passive.stackMetadataKey, passive.onDamageStackMetadataKey, passive.onUndamagedTurnStackMetadataKey]
                .concat(Object.keys(passive.stackCapsByKey || {})).filter(Boolean);
            Object.entries(passive).forEach(([key, value]) => {
                const where = `Passive (${passive.name || 'unnamed'})`;
                if (key === 'awakening') return;
                if (key === 'rules') { checkRulesAt(value, `${where} › Rules`, true); return; }
                if (key === 'counters') {
                    if (!value || typeof value !== 'object' || Array.isArray(value) ||
                        Object.values(value).some((start) => !Number.isFinite(Number(start)))) {
                        add('error', where, 'Counters must each start at a number.');
                    }
                    return;
                }
                const field = passiveFields[key];
                if (field) {
                    checkKind(field.kind, value, `${where} › ${field.label}`, field);
                    return;
                }
                if (counterNames.includes(key) || key === 'stackMetadataKey' || key === 'growPerTurn') return;
                if (key === 'deadAllyDamageBonus' && passive.damageBonusPerDeadAlly) return; // its starting value
                if (statusSettings[key]) {
                    add('error', where, `"${statusSettings[key].label}" doesn't work on a passive. Put it on a Starting status instead.`);
                    return;
                }
                add('warning', where, `"${key}" isn't something a passive reads.`);
            });
            const quest = passive.awakening;
            if (quest && typeof quest === 'object') {
                const where = 'Quest';
                if (!quest.afterOwnerSkillUses && !quest.afterTeamStuns && !quest.afterOwnerTurns && !quest.allyHpBelow && !(quest.allyCharacterIdsAny || []).length && !(Number(quest.progressGoal) > 0)) {
                    add('error', where, 'The quest has no goal, so it can never be completed.');
                }
                checkQuestEvents(quest, where);
                Object.entries(quest).forEach(([key, value]) => {
                    if (key === 'metadata') {
                        checkStatusSettings(value, `${where} › Reward`, { tooltipShownElsewhere: Boolean(quest.completedTooltipText), statusId: quest.statusId });
                        return;
                    }
                    const field = questFields[key];
                    if (!field) {
                        add('warning', where, `"${key}" isn't something a quest reads.`);
                        return;
                    }
                    checkKind(field.kind, value, `${where} › ${field.label}`, field);
                });
                if (quest.afterOwnerSkillUses && quest.progressTooltipTextTemplate && !/\{awakeningSkillUses\}/.test(quest.progressTooltipTextTemplate)) {
                    add('warning', where, 'The in-progress tooltip doesn\'t show progress. Add {awakeningSkillUses} where the count should appear.');
                }
                if (quest.afterTeamStuns && quest.progressTooltipTextTemplate && !/\{awakeningTeamStuns\}/.test(quest.progressTooltipTextTemplate)) {
                    add('warning', where, 'The in-progress tooltip doesn\'t show progress. Add {awakeningTeamStuns} where the count should appear.');
                }
                if (Number(quest.progressGoal) > 0 && quest.progressTooltipTextTemplate && !/\{awakeningProgress\}/.test(quest.progressTooltipTextTemplate)) {
                    add('warning', where, 'The in-progress tooltip doesn\'t show progress. Add {awakeningProgress} where the count should appear.');
                }
            }
        }
        checkKind('statusList', character.startStatuses, 'Starting status');

        checkSwapLoops();

        // ------------------------------------------------------------ resolve references
        const producedOnRoster = new Set();
        roster.forEach((entry) => {
            if (!entry || entry.characterId === character.characterId) return;
            JSON.stringify(entry, (key, value) => {
                if (key === 'statusId' && typeof value === 'string') producedOnRoster.add(value);
                return value;
            });
        });
        const seenStatus = new Set();
        statusRefs.forEach(({ statusId, where }) => {
            if (producedHere.has(statusId) || producedOnRoster.has(statusId) || seenStatus.has(`${statusId}|${where}`)) return;
            seenStatus.add(`${statusId}|${where}`);
            add('warning', where, `Nothing applies a status named "${statusId}", so this can never find it. Check the spelling.`);
        });
        const seenSkill = new Set();
        skillRefs.forEach(({ skillId, where }) => {
            if (ownSkillIds.has(skillId) || seenSkill.has(`${skillId}|${where}`)) return;
            seenSkill.add(`${skillId}|${where}`);
            if (rosterSkillIds.has(skillId)) {
                add('warning', where, `"${skillId}" is another character's skill. That's fine if intended; otherwise check the id.`);
            } else {
                add('error', where, `There's no skill with the id "${skillId}".`);
            }
        });
        return issues;
    }

    return { checkCharacter };
});
