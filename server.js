require('dotenv').config();
const fs = require('fs');
const https = require('https');
const path = require('path');
const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const Joi = require('joi');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const { WebSocketServer, WebSocket } = require('ws');
const battleLogic = require('./battleLogic');
const { reconcileUnitPassive } = require('./services/matchPassives');
const statusDisplay = require('./status-display');
const { sortCharactersByRosterOrder, CANONICAL_ROSTER_ORDER } = require('./data/rosterOrder');
const { localizeArtwork } = require('./services/characterImages');
const { prepareAvatarFromRemote } = require('./services/avatarImage');
const { fetchRemoteImage } = require('./services/remoteImage');
const { evaluateAccess, createCharacterRankAccessService } = require('./services/characterRankAccess');
const { getSupporterTier, serializeSupporter, isSupporter, normalizeSupporterTier } = require('./services/supporters');
const createSkinsService = require('./services/skinsService');
const { createPresenceTracker } = require('./services/presence');
const { createAdminStatistics } = require('./services/adminStatistics');
const { skinView, applySkinToCharacter } = require('./services/skinRules');
const { resolveMatchRyo, resolveEliteBounty, readMatchPerformance } = require('./services/matchRyo');
const { BLACK_MARKET_CHARACTER_IDS, findBlackMarketCharacter } = require('./services/blackMarketCharacters');
const { createReferralService } = require('./services/referrals');
const { ACTIVE_ROSTER_IDS, isActiveCharacter } = require('./data/activeRoster');
const { createRosterVersions, diffRosters } = require('./services/rosterVersions');
const { createCharacterHistory } = require('./services/characterHistory');
const { createMasteryService, describeMastery, NUMERALS: MASTERY_NUMERALS } = require('./services/characterMastery');
const { createCharacterArtStore, CharacterArtError } = require('./services/characterArt');
const { getMissionCharacterTags, teamCoversGroupMembers } = require('./data/missionCharacterTags');
const activeRosterOrder = new Map(ACTIVE_ROSTER_IDS.map((id, index) => [id, index]));
const selectActiveRoster = (entries) => (Array.isArray(entries) ? entries : [])
    .filter(isActiveCharacter)
    .sort((a, b) => (activeRosterOrder.get(a.characterId) ?? 9999) - (activeRosterOrder.get(b.characterId) ?? 9999));
const canonicalCharacters = require('./data/characters/index.js');
const battleBot = require('./services/battleBot');
const towerRun = require('./services/tower/towerRun');
const towerBoss = require('./services/tower/towerBoss');
const { buildScrollStatus, buildScrollBattleStartStatuses } = require('./services/tower/towerScrolls');
// Registers the Tower-only augment hooks with battleLogic (consulted for mode 'tower' only).
const towerAugmentEffects = require('./services/tower/towerAugmentEffects');
let charactersData = selectActiveRoster(canonicalCharacters);
const charactersBrowserScript = `const characters = ${JSON.stringify(localizeArtwork(charactersData))};\nif (typeof window !== 'undefined') window.characters = characters;`;

const app = express();
// Render sits one proxy hop in front of the app. Trusting it makes req.ip the visitor's address,
// so rate limits apply per visitor instead of to everyone at once. Set TRUST_PROXY_HOPS if the
// hosting changes (0 when nothing sits in front).
app.set('trust proxy', Number.parseInt(process.env.TRUST_PROXY_HOPS ?? '1', 10) || false);
// Battle messages are small; cap them so nobody can push huge frames at the server.
const wsServer = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const wsConnections = new Set();
app.use(compression());
// Static files are served below, after page access checks and cache headers.

const { buildBattleBotPersona, generatePersonaName } = require('./services/battleBotPersona');

const PORT = process.env.PORT || 4000;
const TURN_DURATION_MS = 60 * 1000;
const MATCH_FOUND_HOLD_MS = 3 * 1000;
const BATTLE_BOT_QUEUE_TIMEOUT_MS = 3 * 1000;
// A bot "opponent" turns up after a varied wait so it reads like someone else
// entering the queue rather than a fixed timer.
const BATTLE_BOT_QUEUE_JITTER_MS = 7 * 1000;
const pickBattleBotQueueWaitMs = () =>
    BATTLE_BOT_QUEUE_TIMEOUT_MS + Math.floor(Math.random() * (BATTLE_BOT_QUEUE_JITTER_MS + 1));
const getBattleBotQueueWaitMs = (entry) => {
    const waitMs = Number(entry?.battleBotWaitMs);
    return Number.isFinite(waitMs) && waitMs >= BATTLE_BOT_QUEUE_TIMEOUT_MS ? waitMs : BATTLE_BOT_QUEUE_TIMEOUT_MS;
};
const BATTLE_BOT_ACTION_DELAY_MIN_MS = 3 * 1000;
const BATTLE_BOT_ACTION_DELAY_MAX_MS = 7 * 1000;
const getBattleBotActionDelayMs = () =>
    BATTLE_BOT_ACTION_DELAY_MIN_MS +
    Math.floor(Math.random() * (BATTLE_BOT_ACTION_DELAY_MAX_MS - BATTLE_BOT_ACTION_DELAY_MIN_MS + 1));
const BATTLE_BOTS_ENABLED = process.env.ENABLE_BATTLE_BOTS !== 'false';
// Elite encounters: about one ladder bot match in ten is a boss fight. Bosses have
// tougher units and a sharper AI; winning doubles the rewards, losing costs nothing.
const ELITE_ENCOUNTER_CHANCE = 0.1;
const ELITE_ENCOUNTER_HP_MULTIPLIER = 1.5;
const ELITE_ENCOUNTER_REWARD_MULTIPLIER = 2;
const ELITE_BOSS_NAMES = [
    'The Ashen Fang', 'Hollow Mask', 'Crimson Moon Wanderer', 'The Nameless Jonin',
    'Shade of the Valley', 'Grey Heron', 'The Last Lantern', 'Mourning Blade',
    'Widow of the Mist', 'The Ninth Shadow', 'Iron Lotus', 'The Silent Bell',
];
const rollEliteEncounter = (mode, random = Math.random) => mode === 'ladder' && random() < ELITE_ENCOUNTER_CHANCE;
const isEliteEncounterMatch = (match) => Boolean(match?.eliteEncounter);
const DEFAULT_URI = process.env.MONGODB_URI;
const DATABASE_NAME = process.env.MONGODB_DB || 'naruto-arena';
const USERS_COLLECTION = process.env.MONGODB_USERS_COLLECTION || 'users';
const MATCHES_COLLECTION = process.env.MONGODB_MATCHES_COLLECTION || 'matches';
const APP_STATE_COLLECTION = process.env.MONGODB_APP_STATE_COLLECTION || 'app_state';
const NEWS_POSTS_COLLECTION = process.env.MONGODB_NEWS_POSTS_COLLECTION || 'news_posts';
const BUGS_COLLECTION = process.env.MONGODB_BUGS_COLLECTION || 'bug_reports';
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';
const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'naruto_session';
const SESSION_MAX_AGE_MS =
    Number.parseInt(process.env.SESSION_MAX_AGE_MS, 10) || 7 * 24 * 60 * 60 * 1000;
const ALLOW_INSECURE_HTTP = process.env.ALLOW_INSECURE_HTTP === 'true';
const HTTPS_KEY_PATH = process.env.HTTPS_KEY_PATH;
const HTTPS_CERT_PATH = process.env.HTTPS_CERT_PATH;


const LATEST_CHARACTER_RELEASES = [];
const LATEST_CHARACTER_RELEASES_STATE_KEY = 'latest_character_releases';
const MAINTENANCE_MODE_STATE_KEY = 'maintenance_mode';
const LADDER_RANK_RULES_STATE_KEY = 'ladder_rank_rules';
const DEFAULT_PROFILE_AVATAR = 'found-remaster.png';
const LEGACY_DEFAULT_PROFILE_AVATAR = 'found-remaster.png';
const MISSION_CATALOG_STATE_KEY = 'missions';
const LAUNCH_MISSION_CATALOG_VERSION = 6;
let missionCatalogCache = null;
const CHARACTERS_STATE_KEY = 'characters';
const CHARACTER_MIGRATIONS_STATE_KEY = 'character_migrations';
// One-time character migrations. Each one changes the live roster once, on the first boot after
// the deploy that adds it, and is then recorded in app state so it never runs again. A new
// database starts from the code roster, so it records every listed migration as already done.
// To add one, append { id: 'what-it-does-YYYY-MM-DD', characterIds: [...], apply(stored, seed) },
// where apply returns the next character and changes only the fields it means to change.
// Remove an entry once it has run on the live site; data/characters/ already holds the result.
let CHARACTER_MIGRATIONS = [
    {
        // Yashamaru was made in the ACP with his skills written out but no effects. This builds his
        // kit (Character Editor lines) and leaves his names, art, descriptions, costs, classes and
        // cooldowns as they are on the live site.
        id: 'yashamaru-kit-2026-12-05',
        characterIds: ['yashamaru'],
        apply(stored, seed) {
            const seedSkills = new Map((seed.skills || []).map((skill) => [skill.id, skill]));
            const copy = (value) => JSON.parse(JSON.stringify(value));
            return {
                ...stored,
                skills: (stored.skills || []).map((skill) => {
                    const wired = seedSkills.get(skill?.id);
                    if (!wired) return skill;
                    const next = { ...skill, effects: copy(wired.effects || []) };
                    if (wired.actorCondition) next.actorCondition = copy(wired.actorCondition);
                    return next;
                }),
                passive: { ...(stored.passive || {}), rules: copy(seed.passive?.rules || []) },
                startStatuses: copy(seed.startStatuses || []),
            };
        },
    },
    {
        // Shukaku Gaara as published in the ACP, wired to work as his descriptions say: Sand Claw
        // stacks, Constricting Sand Prison (Taijutsu cost, Physical damage, ends once they act),
        // Sand Reconstruction healing, Supreme Sand Claw using up stacks, Shukaku Awakening getting
        // past counters and reflects, and the Take-Over defense. Only these skills' effects, the
        // prison's "can't use while in effect" check and the passive's rules change; names, art,
        // descriptions, costs, classes, cooldowns and the quest stay as they are on the live site.
        id: 'shukaku-gaara-kit-2026-12-08',
        characterIds: ['shukaku-gaara'],
        apply(stored, seed) {
            const wiredSkills = ['shukaku-gaara-sand-claw', 'shukaku-gaara-constricting-sand-prison', 'shukaku-gaara-sand-reconstruction',
                'shukaku-gaara-supreme-sand-claw', 'shukaku-gaara-shukaku-awakening'];
            const seedSkills = new Map((seed.skills || []).map((skill) => [skill.id, skill]));
            const copy = (value) => JSON.parse(JSON.stringify(value));
            return {
                ...stored,
                skills: (stored.skills || []).map((skill) => {
                    const wired = seedSkills.get(skill?.id);
                    if (!wired || !wiredSkills.includes(skill.id)) return skill;
                    const next = { ...skill, effects: copy(wired.effects || []) };
                    if (wired.actorCondition) next.actorCondition = copy(wired.actorCondition);
                    return next;
                }),
                passive: { ...(stored.passive || {}), rules: copy(seed.passive?.rules || []) },
            };
        },
    },
    {
        // Traps and counters whose punishment is all in their follow-up lines had tooltips saying the
        // enemy "suffers nothing else". Tooltip text only, and only where it is still that wording.
        id: 'trap-follow-up-tooltips-2026-12-08',
        characterIds: ['yuhi-kurenai', 'nidaime-hokage'],
        apply(stored) {
            const TRAP = 'If this character uses any skill, it still works and they suffer nothing else.';
            const fixes = {
                yuhi_kurenai_entrap_illusion_trap: [TRAP, 'If this character uses any skill, it still works. Whoever sets it off: they take 10 chakra damage each turn for 2 turns; they are unable to reduce damage or become invulnerable for 2 turns; their skills cost 1 more random chakra for 2 turns.'],
                yuhi_kurenai_tree_binding_death_trap: [TRAP, 'If this character uses any skill, it still works. Whoever sets it off: they are stunned for 1 turn.'],
                yuhi_kurenai_cherry_blossom_suffocation_trap: [TRAP, 'If this character uses any skill, it still works. Whoever sets it off: for 1 turn, their team loses 1 random chakra each turn, starting this turn; they are unable to reduce damage or become invulnerable for 1 turn.'],
                nidaime_hokage_bringer_of_darkness_counter: ['The first enemy to use a harmful non-Strategic skill on this character is countered: their skill is cancelled, and they suffer nothing else.',
                    'The first enemy to use a harmful non-Strategic skill on this character is countered: their skill is cancelled. Whoever sets it off: their skills cost 1 more random chakra for 1 turn.'],
            };
            const fix = (value) => {
                if (Array.isArray(value)) return value.map(fix);
                if (!value || typeof value !== 'object') return value;
                const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fix(entry)]));
                const wording = fixes[next.statusId];
                if (wording && next.metadata?.tooltipText === wording[0]) next.metadata = { ...next.metadata, tooltipText: wording[1] };
                return next;
            };
            return { ...stored, skills: fix(stored.skills || []) };
        },
    },
    {
        // Quick Reflexes in the roster's wording for invulnerability skills. Description text only,
        // and only while it still reads the old way.
        id: 'kyuubi-naruto-quick-reflexes-copy-2026-12-08',
        characterIds: ['kyuubi-naruto'],
        apply(stored) {
            return {
                ...stored,
                skills: (stored.skills || []).map((skill) => (skill?.id === 'kyuubi-naruto-quick-reflexes' &&
                    skill.skilldescription === 'This skill makes Naruto invulnerable for 1 turn.'
                    ? { ...skill, skilldescription: 'Naruto becomes invulnerable for 1 turn.' } : skill)),
            };
        },
    },
    {
        // Earth Prison: the defense tooltip no longer promises the "+5 damage each turn" that was taken
        // out in the ACP, and its "deal 10 less damage" effects on the enemy count as harmful.
        id: 'jirobo-earth-prison-cleanup-2026-12-08',
        characterIds: ['jirobo'],
        apply(stored) {
            const OLD_DEFENSE = "This character has 50 destructible defense. While it lasts, Jirōbō's damage increases by 5 each turn, permanently.";
            const WEAKEN = ['jirobo_earth_prison_of_magnificent_nothingness_classboost', 'jirobo_earth_prison_of_magnificent_nothingness_classboost_2'];
            const fix = (effect) => {
                if (!effect || effect.type !== 'apply_status' || !effect.metadata) return effect;
                if (effect.statusId === 'jirobo_earth_prison_of_magnificent_nothingness_defense' && effect.metadata.tooltipText === OLD_DEFENSE) {
                    return { ...effect, metadata: { ...effect.metadata, tooltipText: 'This character has 50 destructible defense.' } };
                }
                if (WEAKEN.includes(effect.statusId) && effect.metadata.helpful === true) {
                    const { helpful, ...metadata } = effect.metadata;
                    return { ...effect, metadata: { ...metadata, harmful: true } };
                }
                return effect;
            };
            return {
                ...stored,
                skills: (stored.skills || []).map((skill) => (skill?.id === 'jirobo-earth-prison-of-magnificent-nothingness'
                    ? { ...skill, effects: (skill.effects || []).map(fix) } : skill)),
            };
        },
    },
    {
        // Shukaku Gaara's tooltips, easier to read in a match: one idea per line, and Sand Claw
        // stacks show their running totals ("takes 30 piercing physical damage") instead of "10 per
        // stack". Text only (plus the totals the stack tooltips show), and only where a tooltip
        // still reads as the kit shipped on 2026-12-08.
        id: 'shukaku-gaara-tooltips-2026-12-08',
        characterIds: ['shukaku-gaara'],
        apply(stored) {
            const RECONSTRUCTION = 'This character has 15 destructible defense. When it ends, Gaara heals by the defense left.';
            const LATER = 'When this ends, Gaara gains 15 more destructible defense for 1 turn.';
            // statusId: [field, old text, new text, extra settings]
            const TEXTS = {
                shukaku_gaara_sand_claw_mark: ['tooltipTextTemplate',
                    'Sand Claw stacks: {sandClaw}. Each time Gaara uses Sand Claw, this character takes 10 piercing physical damage per stack. Supreme Sand Claw deals 10 more damage per stack and uses them up.',
                    'Sand Claw stacks: {sandClaw}.\nEach time Gaara uses Sand Claw, this character takes {sandClawDamage} piercing physical damage.\nSupreme Sand Claw deals {sandClawDamage} more damage to them and removes the stacks.',
                    { stackDerivedNumericKeys: { sandClawDamage: 10 } }],
                shukaku_gaara_sand_claw_ally_mark: ['tooltipTextTemplate',
                    'Sand Claw stacks: {sandClaw}. Each time Gaara uses Sand Claw, this character gains 10 destructible defense per stack for 1 turn. Supreme Sand Claw gives 10 more destructible defense per stack and uses them up.',
                    'Sand Claw stacks: {sandClaw}.\nEach time Gaara uses Sand Claw, this character gains {sandClawDefense} destructible defense for 1 turn.\nSupreme Sand Claw gives them {sandClawDefense} more destructible defense and removes the stacks.',
                    { stackDerivedNumericKeys: { sandClawDefense: 10 } }],
                shukaku_gaara_sand_claw_stack_defense: ['tooltipTextTemplate',
                    'This character has {destructibleDefensePoints} destructible defense.',
                    'This character has {destructibleDefensePoints} destructible defense from their Sand Claw stacks.'],
                shukaku_gaara_constricting_sand_prison: ['tooltipText',
                    "This character's skills cost 1 additional Taijutsu chakra and their Physical skills deal 20 less damage. Ends once they use a skill.",
                    "This character's skills cost 1 additional Taijutsu chakra.\nTheir Physical skills deal 20 less damage.\nThis ends once they use a skill."],
                shukaku_gaara_constricting_sand_prison_lockskills: ['tooltipText',
                    'Constricting Sand Prison is in effect on an enemy: Gaara cannot use it again until it ends.',
                    "Gaara can't use Constricting Sand Prison while it is on an enemy."],
                shukaku_gaara_sand_reconstruction_defense: ['tooltipText', RECONSTRUCTION,
                    'This character has 15 destructible defense.\nWhen it ends, Gaara heals by whatever is left of it.'],
                shukaku_gaara_sand_reconstruction_defense_2: ['tooltipText', RECONSTRUCTION,
                    'This character has 15 destructible defense.\nWhen it ends, Gaara heals by whatever is left of it.'],
                shukaku_gaara_sand_reconstruction_defense_3: ['tooltipText', RECONSTRUCTION,
                    'This character has 15 destructible defense.\nWhen it ends, Gaara heals by whatever is left of it.'],
                shukaku_gaara_sand_reconstruction_later_2: ['tooltipText',
                    'The following turn: Gaara gains 15 points of destructible defense for 1 turn.', LATER],
                shukaku_gaara_sand_reconstruction_later: ['tooltipText',
                    'In 2 turns: Gaara gains 15 points of destructible defense for 1 turn.', LATER],
                shukaku_gaara_shukaku_take_over_defense: ['tooltipTextTemplate',
                    "This character has {destructibleDefensePoints} destructible defense. Enemy effects can't destroy it.",
                    "This character has {destructibleDefensePoints} destructible defense.\nEnemy effects can't destroy it outright; only damage wears it down."],
            };
            const fix = (value) => {
                if (Array.isArray(value)) return value.map(fix);
                if (!value || typeof value !== 'object') return value;
                const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fix(entry)]));
                const text = TEXTS[next.statusId];
                if (text && next.metadata && next.metadata[text[0]] === text[1]) {
                    next.metadata = { ...next.metadata, [text[0]]: text[2], ...(text[3] || {}) };
                }
                return next;
            };
            const quest = stored.passive?.awakening;
            const OLD_PROGRESS = "Quest: reach 20 progress (progress comes each time Gaara's team ends a turn, each time Gaara uses a skill or each time Gaara takes damage). Progress: {awakeningProgress}/20.\n\nReward: Gaara Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening.";
            const OLD_COMPLETED = 'Shukaku Take-Over is complete. Gaara Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening.';
            const nextQuest = quest ? {
                ...quest,
                ...(quest.progressTooltipTextTemplate === OLD_PROGRESS ? { progressTooltipTextTemplate:
                    "Quest progress: {awakeningProgress}/20.\nGaara gets 1 progress each time his team ends a turn, each time he uses a skill and each time he takes damage.\n\nReward: Shukaku takes over. Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening. Gaara gains destructible defense equal to his current health." } : {}),
                ...(quest.completedTooltipText === OLD_COMPLETED ? { completedTooltipText:
                    'Shukaku has taken over.\nSand Claw is now Supreme Sand Claw, Constricting Sand Prison is now Drilling Air Bullet and Sand Reconstruction is now Shukaku Awakening.' } : {}),
            } : quest;
            return {
                ...stored,
                skills: fix(stored.skills || []),
                passive: stored.passive ? { ...stored.passive, ...(Array.isArray(stored.passive.rules) ? { rules: fix(stored.passive.rules) } : {}),
                    ...(quest ? { awakening: nextQuest } : {}) } : stored.passive,
            };
        },
    },
    {
        // The defense Sand Claw stacks give an ally is placed by Gaara's passive, so it had no icon
        // or name of its own: the match screen showed it as a copy of another status's icon,
        // titled "Status". Display only: it now shows Sand Claw's icon and name. Kept as an admin
        // left it if they already gave it an icon or a name.
        id: 'shukaku-gaara-stack-defense-icon-2026-12-08',
        characterIds: ['shukaku-gaara'],
        apply(stored) {
            const sandClaw = (stored.skills || []).find((skill) => skill?.id === 'shukaku-gaara-sand-claw');
            const icon = sandClaw?.skillimage || 'https://i.imgur.com/SBibatM.png';
            const fix = (value) => {
                if (Array.isArray(value)) return value.map(fix);
                if (!value || typeof value !== 'object') return value;
                const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fix(entry)]));
                if (next.statusId === 'shukaku_gaara_sand_claw_stack_defense' && next.metadata) {
                    next.metadata = {
                        ...next.metadata,
                        statusIcon: next.metadata.statusIcon || icon,
                        sourceSkillName: next.metadata.sourceSkillName || 'Sand Claw',
                    };
                }
                return next;
            };
            return {
                ...stored,
                passive: stored.passive && Array.isArray(stored.passive.rules)
                    ? { ...stored.passive, rules: fix(stored.passive.rules) } : stored.passive,
            };
        },
    },
    {
        // Cleanup of the three Hokage and Shukaku Gaara before testing. Each change applies only
        // where the live value is still the one this was written against, so a newer admin edit wins.
        // Nidaime: Water Control's wording; Bringer of Darkness and Water Formation Wall say what
        // they do; Water Formation Wall gets the Strategic and Instant classes (it had none).
        // Shodai: A World of Trees' physical cost increase lasts its full 3 turns (was 1), all of
        // its defense ends with Shodai, a wrong tooltip and two text fixes.
        // Sandaime: Dead Demon Consuming Seal says it continues if the target dies (unchanged play).
        // Shukaku Gaara: a grammar fix.
        id: 'hokage-and-shukaku-cleanup-2026-12-12',
        characterIds: ['nidaime-hokage', 'shodai-hokage', 'sandaime-hokage', 'shukaku-gaara'],
        apply(stored) {
            // skillId: [[old text, new text]] for skilldescription (a whole description or a phrase in it).
            const SKILL_TEXT = {
                'nidaime-hokage-bringer-of-darkness': [["The countered enemy's skills will cost 1 extra chakra for 1 turn.",
                    "The countered enemy's skills will cost 1 extra chakra for 2 turns."]],
                'nidaime-hokage-water-formation-wall': [['Nidaime makes all team members invulnerable to chakra and affliction skills. For 1 turn, they will ignore stuns.',
                    "For 1 turn, Nidaime makes all team members invulnerable to chakra and affliction skills. During this time, stuns don't stop them: a skill that would be stunned costs 1 extra random chakra instead."]],
                'shodai-hokage-tree-strangulation': [['On the second turn turn,', 'On the second turn,']],
                'shodai-hokage-tree-strangulation-transformed': [['Shodai Hokage and his allies gain 10 destructible defense and deals 5 physical damage to all enemies.',
                    'Shodai Hokage and his allies gain 10 destructible defense, and Shodai deals 5 physical damage to all enemies.']],
                'sandaime-hokage-dead-demon-consuming-seal': [['This skill cannot be removed or ignored and ends if Sandaime dies.',
                    'This skill cannot be removed or ignored. It ends if Sandaime dies, but not if the target dies.']],
                'shukaku-gaara-sand-claw': [['These effects stacks and end if Gaara dies.', 'These effects stack and end if Gaara dies.']],
            };
            const fixStatus = (value) => {
                if (Array.isArray(value)) return value.map(fixStatus);
                if (!value || typeof value !== 'object') return value;
                const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fixStatus(entry)]));
                if (next.statusId === 'shodai_hokage_a_world_of_trees_costmore' && next.duration === 1) next.duration = 3;
                if (next.statusId === 'shodai_hokage_a_world_of_trees_transform' && next.metadata?.tooltipText ===
                    'Tree Strangulation becomes Tree Strangulation (Transformed).') {
                    next.metadata = { ...next.metadata, tooltipText: 'Tree Wave Destruction hits all enemies and gives all allies destructible defense.' };
                }
                if (['shodai_hokage_a_world_of_trees_defense_2', 'shodai_hokage_a_world_of_trees_defense_3'].includes(next.statusId) &&
                    next.metadata && next.metadata.removeOnSourceDeath === undefined) {
                    next.metadata = { ...next.metadata, removeOnSourceDeath: true };
                }
                return next;
            };
            const skills = (stored.skills || []).map((skill) => {
                if (!skill || typeof skill !== 'object') return skill;
                let next = { ...skill, effects: fixStatus(skill.effects || []) };
                (SKILL_TEXT[skill.id] || []).forEach(([from, to]) => {
                    if (typeof next.skilldescription === 'string' && next.skilldescription.includes(from)) {
                        next = { ...next, skilldescription: next.skilldescription.replace(from, to) };
                    }
                });
                if (skill.id === 'nidaime-hokage-water-formation-wall' && Array.isArray(skill.classes) && !skill.classes.length) {
                    next = { ...next, classes: ['Strategic', 'Instant'] };
                }
                return next;
            });
            const passive = stored.passive && stored.passive.description ===
                "When an enemy uses a skill with increased cost, Nidaime's team heals 5 hp."
                ? { ...stored.passive, description: "When an enemy uses a cost-increased skill, Nidaime's team heals 5 hp." }
                : stored.passive;
            return { ...stored, skills, passive };
        },
    },
    {
        // Description and tooltip polish for the three Hokage and Shukaku Gaara, following
        // docs/TOOLTIP_STYLE.md. Text only: each line changes only where the live text is still the
        // text it was written against, so a newer admin edit wins.
        id: 'hokage-and-shukaku-text-polish-2026-12-12',
        characterIds: ['sandaime-hokage', 'shodai-hokage', 'nidaime-hokage', 'shukaku-gaara'],
        apply(stored) {
            // characterId: { bio, skills: { skillId: [old, new] }, tooltips: { statusId: [old, new] }, passive }
            const TEXT = {
                'sandaime-hokage': {
                    skills: {
                        'sandaime-hokage-dead-demon-consuming-seal': ["Sandaime deals 40 affliction damage to one enemy each turn, fully stunning them and making them unable to reduce damage or become invulnerable. During this time, Sandaime himself takes 20 affliction damage and is stunned every turn. This skill cannot be removed or ignored. It ends if Sandaime dies, but not if the target dies.",
                            "Sandaime seals an enemy until he dies. Each turn, that enemy takes 40 affliction damage, is fully stunned and can't reduce damage or become invulnerable. Each turn, Sandaime takes 20 affliction damage and is stunned. This skill can't be removed or ignored, and it continues even if the target dies."],
                        'sandaime-hokage-summoning-enma': ["For the rest of the game, Sandaime and his allies gain 5 damage reduction that cannot be pierced. Enemies who use a skill on them will take 5 piercing physical damage. This skill continues after Sandaime dies and becomes Adamantine Prison Wall.",
                            "For the rest of the game, Sandaime and his allies gain 5 damage reduction that can't be pierced, and enemies who use a skill on them take 5 piercing physical damage. These effects continue after Sandaime dies. This skill is then replaced by Adamantine Prison Wall."],
                        'sandaime-hokage-adamantine-prison-wall': ["Sandaime or an ally become immortal and invulnerable for 1 turn.",
                            "Sandaime or an ally becomes invulnerable and can't die for 1 turn."],
                    },
                    tooltips: {
                        sandaime_hokage_fire_dragon_flame_missile_later: ["The following turn: Hokage deals 15 affliction damage to the target.",
                            "The following turn, this character takes 15 affliction damage."],
                        sandaime_hokage_dead_demon_consuming_seal_damageovertime: ["This character takes 40 affliction damage each turn.",
                            "This character takes 40 affliction damage each turn until Sandaime dies."],
                        sandaime_hokage_dead_demon_consuming_seal_stun: ["This character is stunned.",
                            "This character is stunned until Sandaime dies."],
                        sandaime_hokage_dead_demon_consuming_seal_cantprotect: ["This character cannot reduce damage or become invulnerable.",
                            "This character can't reduce damage or become invulnerable until Sandaime dies."],
                        sandaime_hokage_dead_demon_consuming_seal_stun_2: ["This character is stunned.",
                            "This character is stunned for the rest of the game."],
                        sandaime_hokage_dead_demon_consuming_seal_damageovertime_2: ["This character takes 20 affliction damage each turn.",
                            "This character takes 20 affliction damage each turn for the rest of the game."],
                        sandaime_hokage_enma_assist: ["Enma Assist: the first time a blow would kill this character, they heal back to 20.",
                            "The first time this character would die, they survive and heal back to 20 health."],
                    },
                    passive: ["If Summoning: Enma is active, Sandaime Hokage will ignore the first time he would be killed, healing back to 20 hp instead.",
                        "Once Summoning: Enma has been used, the first time Sandaime would die, he survives and heals back to 20 health instead."],
                },
                'shodai-hokage': {
                    skills: {
                        'shodai-hokage-a-world-of-trees': ["For 3 turns, all enemies will have their cooldowns increased by 1, and their physical skills cost 1 extra chakra. Each turn, all team members will gain 10 destructible defense. During this time, his other skills will be enhanced.",
                            "For 3 turns, all enemies' cooldowns are increased by 1 and their physical skills cost 1 extra random chakra. Shodai's team gains 10 permanent destructible defense now and again on each of the next 2 turns; this defense is lost if Shodai dies. During this time, Tree Strangulation costs 1 less random chakra and Tree Wave Destruction affects all enemies and all allies."],
                        'shodai-hokage-tree-strangulation': ["One enemy will take 20 physical damage each turn for 2 turns. On the first turn, their non-affliction damage will be reduced by 20. On the second turn, their physical and chakra skills will be stunned for 1 turn. During A World of Trees this skill costs 1 less chakra.",
                            "Shodai deals 20 physical damage to an enemy each turn for 2 turns. On the first turn, that enemy deals 20 less non-affliction damage. On the second turn, their physical and chakra skills are stunned for 1 turn. During A World of Trees, this skill costs 1 less random chakra."],
                        'shodai-hokage-tree-wave-destruction': ["Shodai Hokage gains 10 destructible defense and deals 5 physical damage to an enemy. The following turn, they will take 10 physical damage. During A World of Trees, this skill targets all enemies and team members.",
                            "Shodai gains 10 destructible defense and deals 5 physical damage to an enemy. The following turn, that enemy takes 10 physical damage. During A World of Trees, this skill hits all enemies and all of Shodai's allies gain the destructible defense."],
                        'shodai-hokage-tree-strangulation-transformed': ["Shodai Hokage and his allies gain 10 destructible defense, and Shodai deals 5 physical damage to all enemies. The following turn, they will take 10 physical damage.",
                            "Shodai and his allies gain 10 destructible defense, and Shodai deals 5 physical damage to all enemies. The following turn, they take 10 physical damage."],
                    },
                    tooltips: {
                        shodai_hokage_a_world_of_trees_defense: ["This character has 10 destructible defense.",
                            "This character has 10 destructible defense. It is lost if Shodai dies."],
                        shodai_hokage_a_world_of_trees_defense_2: ["This character has 10 destructible defense.",
                            "This character has 10 destructible defense. It is lost if Shodai dies."],
                        shodai_hokage_a_world_of_trees_defense_3: ["This character has 10 destructible defense.",
                            "This character has 10 destructible defense. It is lost if Shodai dies."],
                        shodai_hokage_a_world_of_trees_later: ["The following turn: Hokage and allies gain 10 points of destructible defense for the rest of the match.",
                            "The following turn, this character gains 10 more permanent destructible defense."],
                        shodai_hokage_a_world_of_trees_later_2: ["In 2 turns: Hokage and allies gain 10 points of destructible defense for the rest of the match.",
                            "In 2 turns, this character gains 10 more permanent destructible defense."],
                        shodai_hokage_tree_strangulation_later: ["The following turn: The target's Physical and Chakra skills are stunned for 1 turn.",
                            "The following turn, this character's physical and chakra skills are stunned for 1 turn."],
                        shodai_hokage_tree_strangulation_stun: ["This character's Physical and Chakra skills are stunned.",
                            "This character's physical and chakra skills are stunned."],
                        shodai_hokage_tree_wave_destruction_later: ["The following turn: Hokage deals 10 damage to the target.",
                            "The following turn, this character takes 10 physical damage."],
                        shodai_hokage_tree_wave_destruction_later_2: ["The following turn: Hokage deals 10 physical damage to all enemies.",
                            "The following turn, this character takes 10 physical damage."],
                    },
                    passive: ["Each turn, allies who have any destructible defense heal 5 hp.",
                        "Each turn, Shodai and his allies heal 5 health while they have destructible defense. This ends if Shodai dies."],
                },
                'nidaime-hokage': {
                    bio: ["The second Hokage of the Hidden Leaf Village; Tobirama, a member of the Senju clan, puts the well being of the village and people above all else. Tobirama is a master of many jutsu, using both ninjutsu and genjutsu to stop the enemies in different ways.",
                        "The second Hokage of the Hidden Leaf Village; Tobirama, a member of the Senju clan, puts the well-being of the village and its people above all else. Tobirama is a master of many jutsu, using both ninjutsu and genjutsu to stop his enemies in different ways."],
                    skills: {
                        'nidaime-hokage-water-colliding-wave': ["Nidaime deals 15 chakra damage to all enemies for 2 turns. For 2 turns, all team members will have 10 damage reduction and this skill will be replaced by Water Assault.",
                            "Nidaime deals 15 chakra damage to all enemies each turn for 2 turns. During this time, his team has 10 damage reduction and this skill is replaced by Water Assault."],
                        'nidaime-hokage-bringer-of-darkness': ["Nidaime counters the first non-strategic skill used on his team for 1 turn, invisible to the enemy. The countered enemy's skills will cost 1 extra chakra for 2 turns.",
                            "For 1 turn, each member of Nidaime's team counters the first harmful non-strategic skill an enemy uses on them. This skill is invisible. Each countered enemy's skills cost 1 extra random chakra for 2 turns."],
                        'nidaime-hokage-water-assault': ["Nidaime deals 20 chakra damage to all enemies. For 2 turns, their skills will cost 1 extra chakra.",
                            "Nidaime deals 20 chakra damage to all enemies. For 2 turns, their skills cost 1 extra random chakra."],
                    },
                    tooltips: {
                        nidaime_hokage_bringer_of_darkness_counter: ["The first enemy to use a harmful non-Strategic skill on this character is countered: their skill is cancelled. Whoever sets it off: their skills cost 1 more random chakra for 2 turns.",
                            "The first harmful non-strategic skill an enemy uses on this character is countered. That enemy's skills cost 1 extra random chakra for 2 turns."],
                        nidaime_hokage_water_formation_wall_stunscostmore: ["Stuns don't stop this character: while stunned, the skills they lock cost 1 more random chakra.",
                            "Stuns don't stop this character: a skill that would be stunned costs 1 extra random chakra instead."],
                    },
                },
                'shukaku-gaara': {
                    skills: {
                        'shukaku-gaara-sand-claw': ["Gaara deals 15 piercing physical damage to an enemy or gives an ally 20 destructible defense for 1 turn. Gaara also gains 10 destructible defense this turn. For the rest of the game, when Gaara uses this skill again, enemies affected by it will take 10 piercing physical damage and allies affected by it will gain 10 destructible defense for 1 turn. These effects stack and end if Gaara dies.",
                            "Gaara deals 15 piercing physical damage to an enemy, or gives an ally 20 destructible defense for 1 turn, and gains 10 destructible defense for 1 turn himself. The target also gains a Sand Claw stack. For the rest of the game, each time Gaara uses this skill, every enemy with stacks takes 10 piercing physical damage per stack and every ally with stacks gains 10 destructible defense per stack for 1 turn. Stacks end if Gaara dies."],
                        'shukaku-gaara-constricting-sand-prison': ["Gaara increases an enemy's cost by 1 taijutsu chakra and reduces their physical damage by 20, permanently. This skill ends if the target uses a skill or if Gaara dies, and cannot be used while in effect.",
                            "Gaara makes an enemy's skills cost 1 extra taijutsu chakra and their physical skills deal 20 less damage. This lasts until that enemy uses a skill or Gaara dies. This skill can't be used while it is in effect."],
                        'shukaku-gaara-sand-reconstruction': ["Each turn for 3 turns, Gaara will gain 15 destructible defense that lasts 1 turn. By the end of each turn, Gaara will be healed for whatever amount is left of that defense.",
                            "For 3 turns, Gaara gains 15 destructible defense each turn that lasts 1 turn. When each one ends, Gaara heals by whatever is left of it."],
                        'shukaku-gaara-supreme-sand-claw': ["Shukaku Gaara deals 25 physical damage to all enemies and gives all allies 25 destructible defense for 1 turn. Each stack of Sand Claw on them increases this skill's damage or destructible defense by 10, consuming the stacks. This skill ignores invulnerability.",
                            "Shukaku deals 25 physical damage to all enemies and gives all allies 25 destructible defense for 1 turn. Each Sand Claw stack on a character adds 10 to the damage or defense they receive, and the stacks are used up. This skill ignores invulnerability."],
                        'shukaku-gaara-drilling-air-bullet': ["Shukaku Gaara deals 60 chakra damage to an enemy. This skill ignores invulnerability.",
                            "Shukaku deals 60 chakra damage to an enemy. This skill ignores invulnerability."],
                        'shukaku-gaara-shukaku-awakening': ["Shukaku gains 1 bloodline chakra. Supreme Sand Claw and Drilling Air Bullet will ignore enemy counter and reflect skills for 1 turn.",
                            "Shukaku gains 1 bloodline chakra. For 1 turn, Supreme Sand Claw and Drilling Air Bullet can't be countered or reflected."],
                    },
                    tooltips: {
                        shukaku_gaara_constricting_sand_prison: ["This character's skills cost 1 additional Taijutsu chakra.\nTheir Physical skills deal 20 less damage.\nThis ends once they use a skill.",
                            "This character's skills cost 1 additional Taijutsu chakra.\nTheir Physical skills deal 20 less damage.\nThis ends once they use a skill or Gaara dies."],
                    },
                    passive: ["Quest: End 20 turns. When Gaara uses a skill or when he takes damage, this quest also advances +1.\nReward: Shukaku will take over, replacing Gaara's abilities. When this happens, Gaara will gain destructible defense equal to his current health. This destructible defense cannot be instantly destroyed by enemy effects.",
                        "Quest: reach 20 progress. Gaara gains 1 progress each time his team ends a turn, each time he uses a skill and each time he takes damage.\nReward: Shukaku takes over. Sand Claw becomes Supreme Sand Claw, Constricting Sand Prison becomes Drilling Air Bullet and Sand Reconstruction becomes Shukaku Awakening. Gaara gains destructible defense equal to his current health, which enemy effects can't destroy outright; only damage wears it down."],
                },
            };
            const text = TEXT[stored.characterId || stored.id];
            if (!text) return stored;
            const swap = (current, pair) => (pair && current === pair[0] ? pair[1] : current);
            const fix = (value) => {
                if (Array.isArray(value)) return value.map(fix);
                if (!value || typeof value !== 'object') return value;
                const next = Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, fix(entry)]));
                const pair = text.tooltips[next.statusId];
                if (pair && next.metadata && next.metadata.tooltipText === pair[0]) {
                    next.metadata = { ...next.metadata, tooltipText: pair[1] };
                }
                return next;
            };
            return {
                ...stored,
                ...(text.bio ? { characterdeescription: swap(stored.characterdeescription, text.bio) } : {}),
                skills: (stored.skills || []).map((skill) => (skill && typeof skill === 'object'
                    ? { ...fix(skill), skilldescription: swap(skill.skilldescription, text.skills[skill.id]) } : skill)),
                passive: stored.passive && typeof stored.passive === 'object'
                    ? { ...fix(stored.passive), description: swap(stored.passive.description, text.passive) } : stored.passive,
            };
        },
    },
    {
        // Tree Wave Destruction's 10 damage the following turn is physical, as its description says
        // and as the A World of Trees version already deals it. Only that one damage line changes,
        // and only if it has no damage type yet.
        id: 'shodai-tree-wave-physical-2026-12-12',
        characterIds: ['shodai-hokage'],
        apply(stored) {
            const skills = (stored.skills || []).map((skill) => {
                if (skill?.id !== 'shodai-hokage-tree-wave-destruction') return skill;
                return {
                    ...skill,
                    effects: (skill.effects || []).map((effect) => {
                        if (effect?.statusId !== 'shodai_hokage_tree_wave_destruction_later' ||
                            !Array.isArray(effect.metadata?.onExpireEffects)) return effect;
                        return {
                            ...effect,
                            metadata: {
                                ...effect.metadata,
                                onExpireEffects: effect.metadata.onExpireEffects.map((entry) =>
                                    (entry?.type === 'damage' && entry.metadata && !entry.metadata.damageType
                                        ? { ...entry, metadata: { damageType: 'physical', ...entry.metadata } } : entry)),
                            },
                        };
                    }),
                };
            });
            return { ...stored, skills };
        },
    },
    {
        // Display only: when Sandaime's Enma Assist saves him, he shows a 1-turn "Enma Assist"
        // status with the passive's icon, so both players can see it happened (it used to just
        // vanish). How the passive plays is unchanged.
        id: 'sandaime-enma-assist-indicator-2026-12-12',
        characterIds: ['sandaime-hokage'],
        apply: (stored) => addEnmaAssistIndicator(stored),
    },
];
// Adds the "Enma Assist" indicator to the rule that heals Sandaime when he would die. Only a rule
// that still removes Enma Assist when it fires gets it, and never twice.
const ENMA_ASSIST_STATUS_ID = 'sandaime_hokage_enma_assist';
const ENMA_ASSIST_TRIGGERED_STATUS_ID = 'sandaime_hokage_enma_assist_triggered';
function addEnmaAssistIndicator(stored) {
    const icon = stored?.passive?.icon || 'https://i.imgur.com/ETOptUZ.png';
    const indicator = {
        type: 'apply_status',
        statusId: ENMA_ASSIST_TRIGGERED_STATUS_ID,
        duration: 1,
        metadata: {
            helpful: true,
            cannotBeCleansed: true,
            cannotBeRemoved: true,
            statusIcon: icon,
            tooltipText: 'Enma Assist: Enma saved Sandaime from a killing blow and healed him back to 20 health. This can only happen once.',
        },
        on: 'owner',
    };
    const fixRule = (rule) => {
        const actions = Array.isArray(rule?.do) ? rule.do : null;
        if (!actions || rule?.when?.event !== 'healthBelow') return rule;
        if (!actions.some((action) => action?.type === 'remove_status' && action.statusId === ENMA_ASSIST_STATUS_ID)) return rule;
        if (actions.some((action) => action?.statusId === ENMA_ASSIST_TRIGGERED_STATUS_ID)) return rule;
        return { ...rule, do: [...actions, indicator] };
    };
    const skills = (stored.skills || []).map((skill) => ({
        ...skill,
        effects: (skill?.effects || []).map((effect) =>
            (effect?.statusId === ENMA_ASSIST_STATUS_ID && Array.isArray(effect.metadata?.rules)
                ? { ...effect, metadata: { ...effect.metadata, rules: effect.metadata.rules.map(fixRule) } }
                : effect)),
    }));
    return { ...stored, skills };
}
const completedMigrationFields = (migrations, at) =>
    Object.fromEntries(migrations.map((migration) => [`completed.${migration.id}`, at]));
const DEFAULT_MISSION_CATALOG = require('./data/launchMissions');
const { NEW_MISSION_IDS_V6 } = DEFAULT_MISSION_CATALOG;

let mongoClient;
let usersCollection;
const referralService = createReferralService({ getUsersCollection: () => usersCollection });
let matchesCollection;
let appStateCollection;
const characterRankAccess = createCharacterRankAccessService({
    getCollection: () => appStateCollection,
    getCharacters: () => charactersData,
});
let characterHistoryCollection;
let characterArtCollection;
const characterHistory = createCharacterHistory({ getCollection: () => characterHistoryCollection });
const characterArtStore = createCharacterArtStore({ getCollection: () => characterArtCollection });
let newsPostsCollection;
let clanWarsCollection;
// Set once the database is ready; the match endpoints use it for war battles.
let clanWarsRouter = null;
// Set once the database is ready; Tower matches report their results through it.
let towerRunsCollection;
let towerRouter = null;
let cosmeticsService = require('./services/cosmeticsService.js')({});
// Character Mastery: permanent per-character progression. Awards are paid when a match ends.
let characterMasteryCollection;
let characterMasteryAwardsCollection;
let characterMasteryLogCollection;
const masteryService = createMasteryService({
    getMasteryCollection: () => characterMasteryCollection,
    getAwardsCollection: () => characterMasteryAwardsCollection,
    getLogCollection: () => characterMasteryLogCollection,
    getAppState: () => appStateCollection,
});
const matchSocketRooms = new Map();

const activeMatchesMap = new Map();

// Each match plays on the roster version it started with; ACP balance changes reach new matches only.
const rosterVersions = createRosterVersions({
    getAppState: () => appStateCollection,
    getMatches: () => matchesCollection,
    getLocalMatches: () => activeMatchesMap.values(),
});
const rosterForMatch = (match) => rosterVersions.forMatch(match, charactersData);
// Black Market skins: picture swaps players buy with Blood. Each match keeps a snapshot of the skins
// its players wore when it started (players[].skins), so a later catalog edit can't change a battle.
const skinsService = createSkinsService({ getAppState: () => appStateCollection });
// Retired characters stay in the roster (matches, saved teams and stats refer to roster
// positions) but are hidden everywhere and can't be picked.
const isRetiredCharacter = (character) => Boolean(character && character.retired === true);
const findRosterCharacter = (characterId) => {
    const id = String(characterId || '').trim().toLowerCase();
    return id ? (Array.isArray(charactersData) ? charactersData : [])
        .find((character) => String(character?.characterId || '').toLowerCase() === id) || null : null;
};

async function getMatchActive(matchId) {
    if (activeMatchesMap.has(matchId)) return activeMatchesMap.get(matchId);
    const match = await matchesCollection.findOne({ matchId });
    if (match && match.status !== 'ended') {
        activeMatchesMap.set(matchId, match);
    }
    return match;
}

function updateMatchActive(matchId, updateObj) {
    const match = activeMatchesMap.get(matchId);
    if (match && updateObj.$set) {
        Object.assign(match, updateObj.$set);
        if (updateObj.$set.status === 'ended') {
            activeMatchesMap.delete(matchId);
        }
    }
    // Background save. Shutdown waits for these so a deploy doesn't drop the last turn.
    const save = matchesCollection.updateOne({ matchId }, updateObj)
        .catch(err => console.error("Active match save error:", err))
        .finally(() => pendingMatchSaves.delete(save));
    pendingMatchSaves.add(save);
    return Promise.resolve({ matchedCount: 1, modifiedCount: 1 });
}
const pendingMatchSaves = new Set();

// Copies each human player's equipped skins for the characters on their team onto their match
// entry, keyed by characterId (a team never repeats a character). Looks only: never blocks a match.
async function attachEquippedSkins(matchObj) {
    const players = Array.isArray(matchObj?.players) ? matchObj.players : [];
    const humans = players.filter((player) => player && player.username && !player.isBot && !isGameBotUsername(player.username));
    if (!humans.length || !usersCollection) return;
    try {
        const catalog = await skinsService.loadCatalog();
        if (!catalog.length) return;
        const byId = new Map(catalog.map((skin) => [skin.id, skin]));
        const users = await usersCollection
            .find({ username: { $in: humans.map((player) => player.username) } },
                { projection: { username: 1, 'profile.equippedSkins': 1, 'profile.inventory.skins': 1 } })
            .toArray();
        humans.forEach((player) => {
            const user = users.find((entry) => entry.username === player.username);
            const equipped = user?.profile?.equippedSkins || {};
            const owned = new Set(Array.isArray(user?.profile?.inventory?.skins) ? user.profile.inventory.skins : []);
            const skins = {};
            (Array.isArray(player.team) ? player.team : []).forEach((slot) => {
                const characterId = getRosterCharacterId(slot);
                const skin = characterId ? byId.get(equipped[characterId]) : null;
                if (skin && skin.characterId === characterId && owned.has(skin.id)) skins[characterId] = skinView(skin);
            });
            if (Object.keys(skins).length) player.skins = skins;
        });
    } catch (error) {
        console.error('Could not attach equipped skins to a match:', error);
    }
}

// The roster a battle screen draws for one viewer: each side's skins on its own characters. When
// both sides field the same character, the shared roster keeps the viewer's own look and the battle
// screen draws the opponent's card from opponent.skins.
const applyMatchSkinsToRoster = (roster, match, viewerUsername) => {
    const players = Array.isArray(match?.players) ? match.players : [];
    if (!players.some((player) => player && player.skins)) return roster;
    const viewer = players.find((player) => player?.username === viewerUsername) || null;
    const viewerCharacters = new Set((Array.isArray(viewer?.team) ? viewer.team : []).map(getRosterCharacterId).filter(Boolean));
    const overlay = {};
    players.filter((player) => player && player !== viewer).forEach((player) => {
        Object.entries(player.skins || {}).forEach(([characterId, view]) => {
            if (!viewerCharacters.has(characterId)) overlay[characterId] = view;
        });
    });
    Object.assign(overlay, viewer?.skins || {});
    if (!Object.keys(overlay).length) return roster;
    return roster.map((character) => {
        const view = character && overlay[normalizeCharacterId(character.characterId)];
        return view ? applySkinToCharacter(character, view) : character;
    });
};

async function insertMatchActive(matchObj) {
    await attachEquippedSkins(matchObj);
    rosterVersions.stamp(matchObj);
    grantOpeningCharacterPassiveChakra(matchObj);
    if (matchObj && matchObj.matchId && matchObj.status !== 'ended') {
        activeMatchesMap.set(matchObj.matchId, matchObj);
    }
    return matchesCollection.insertOne(matchObj);
}

let turnSweepTimer = null;
let sessionCacheSweepTimer = null;
const activeBattleBotTurns = new Set();
const scheduledBattleBotTurns = new Set();
const GAME_BOT_USERNAME_PREFIX = '__game_bot__:';
const GAME_BOT_DISPLAY_NAME = 'Rogue Ninja';
const TRAINING_DUMMY_DISPLAY_NAME = 'Training Dummy';

const DEFAULT_CLAN_RANK_NAMES = {
    clanLeader: 'Clan Leader',
    leader: 'Leader',
    captain: 'Captain',
    lieutenant: 'Lieutenant',
    member: 'Member',
    trial: 'Trial',
};

const LADDER_MAX_LEVEL = 80;
const LADDER_MAX_EXPERIENCE_POINTS = 120000;
const DEFAULT_LADDER_RANK_TIERS = [
    { minLevel: 76, rank: '#1 Shinobi', hatUrl: 'hats/hokage.png' },
    { minLevel: 71, rank: 'Sage of Six Paths', hatUrl: 'hats/hokage.png' },
    { minLevel: 66, rank: 'Otsutsuki', hatUrl: 'hats/sannin.png' },
    { minLevel: 61, rank: 'Edo Tensei', hatUrl: 'hats/akatsuki.png' },
    { minLevel: 56, rank: 'Kage', hatUrl: 'hats/kage.png' },
    { minLevel: 51, rank: 'Shadow Hokage', hatUrl: 'hats/hokage.png' },
    { minLevel: 46, rank: "Susano'o", hatUrl: 'hats/jinch.png' },
    { minLevel: 41, rank: 'Jinchurikki', hatUrl: 'hats/jinch.png' },
    { minLevel: 36, rank: 'Sannin', hatUrl: 'hats/sannin.png' },
    { minLevel: 31, rank: 'Akatsuki', hatUrl: 'hats/akatsuki.png' },
    { minLevel: 26, rank: 'Missing-nin', hatUrl: 'hats/missingnin.png' },
    { minLevel: 21, rank: 'ANBU', hatUrl: 'hats/anbu.png' },
    { minLevel: 16, rank: 'Jounin', hatUrl: 'hats/jounin.png' },
    { minLevel: 11, rank: 'Chuunin', hatUrl: 'hats/chunin.png' },
    { minLevel: 6, rank: 'Genin', hatUrl: 'hats/genin.png' },
    { minLevel: 1, rank: 'Academy Student', hatUrl: 'hats/academy.png' },
];
let activeLadderRankTiers = DEFAULT_LADDER_RANK_TIERS.map((tier) => ({ ...tier }));
const HOKAGE_RANK_INFO = {
    rank: '#1 Shinobi',
    hatUrl: 'hats/hokage.png',
};
const LADDER_EXP_CURVE_POWER = 1.38;

const cloneLadderRankTiers = (tiers = activeLadderRankTiers) =>
    (Array.isArray(tiers) ? tiers : []).map((tier) => ({ ...tier }));

const normalizeLadderRankTiersForSave = (tiers) => {
    if (!Array.isArray(tiers) || !tiers.length) {
        throw new Error('At least one rank tier is required.');
    }

    const seenLevels = new Set();
    const normalizedTiers = tiers.map((tier) => {
        const minLevel = Math.max(1, Math.min(LADDER_MAX_LEVEL, Math.round(Number(tier?.minLevel) || 0)));
        const rank = typeof tier?.rank === 'string' ? tier.rank.trim() : '';
        const hatUrl =
            typeof tier?.rankHatUrl === 'string'
                ? tier.rankHatUrl.trim()
                : typeof tier?.hatUrl === 'string'
                ? tier.hatUrl.trim()
                : '';

        if (!minLevel || !rank) {
            throw new Error('Each rank tier needs a starting level and rank name.');
        }
        if (seenLevels.has(minLevel)) {
            throw new Error(`Duplicate rank starting level: ${minLevel}.`);
        }
        seenLevels.add(minLevel);
        return {
            minLevel,
            rank: rank.slice(0, 40),
            hatUrl: hatUrl.slice(0, 220),
        };
    });

    if (!seenLevels.has(1)) {
        throw new Error('Rank tiers must include a level 1 starting rank.');
    }

    return normalizedTiers.sort((left, right) => right.minLevel - left.minLevel);
};

const setActiveLadderRankTiers = (tiers) => {
    activeLadderRankTiers = normalizeLadderRankTiersForSave(tiers);
    return cloneLadderRankTiers();
};

const getDefaultLadderRankTiers = () => cloneLadderRankTiers(DEFAULT_LADDER_RANK_TIERS);

const getStoredLadderRankTiers = async () => {
    if (!appStateCollection) {
        return setActiveLadderRankTiers(getDefaultLadderRankTiers());
    }

    const state = await appStateCollection.findOne({ key: LADDER_RANK_RULES_STATE_KEY });
    try {
        const storedTiers = Array.isArray(state?.rankTiers) ? state.rankTiers : [];
        return setActiveLadderRankTiers(storedTiers.length ? storedTiers : getDefaultLadderRankTiers());
    } catch (error) {
        console.warn('Stored ladder rank rules are invalid; falling back to defaults:', error.message);
        return setActiveLadderRankTiers(getDefaultLadderRankTiers());
    }
};

const saveLadderRankTiers = async (tiers, updatedBy) => {
    const normalizedTiers = setActiveLadderRankTiers(tiers);
    await appStateCollection.updateOne(
        { key: LADDER_RANK_RULES_STATE_KEY },
        {
            $set: {
                key: LADDER_RANK_RULES_STATE_KEY,
                rankTiers: normalizedTiers,
                updatedAt: new Date(),
                updatedBy: updatedBy || '',
            },
        },
        { upsert: true }
    );
    return normalizedTiers;
};

const resetLadderRankTiers = async () => {
    const defaultTiers = setActiveLadderRankTiers(getDefaultLadderRankTiers());
    if (appStateCollection) {
        await appStateCollection.deleteOne({ key: LADDER_RANK_RULES_STATE_KEY });
    }
    return defaultTiers;
};

const getBaseRankInfoForLevel = (level) => {
    const normalizedLevel = Math.max(1, Number(level) || 1);
    return (
        activeLadderRankTiers.find((entry) => normalizedLevel >= entry.minLevel) ||
        activeLadderRankTiers[activeLadderRankTiers.length - 1]
    );
};

const getRankInfoForLevel = (level, isHokage = false) => {
    const normalizedLevel = Math.max(1, Number(level) || 1);
    if (isHokage && normalizedLevel >= 76) {
        return HOKAGE_RANK_INFO;
    }
    return getBaseRankInfoForLevel(normalizedLevel);
};

const getCumulativeExperienceThreshold = (level) => {
    const normalizedLevel = Math.min(LADDER_MAX_LEVEL, Math.max(1, Number(level) || 1));
    if (normalizedLevel <= 1) {
        return 0;
    }
    if (normalizedLevel === 2) {
        return 200;
    }
    if (normalizedLevel >= LADDER_MAX_LEVEL) {
        return LADDER_MAX_EXPERIENCE_POINTS;
    }
    const progress = (normalizedLevel - 1) / (LADDER_MAX_LEVEL - 1);
    return Math.max(0, Math.round(LADDER_MAX_EXPERIENCE_POINTS * Math.pow(progress, LADDER_EXP_CURVE_POWER)));
};

const getExperienceRequiredForNextLevel = (level) => {
    const normalizedLevel = Math.max(1, Number(level) || 1);
    if (normalizedLevel >= LADDER_MAX_LEVEL) {
        return 0;
    }
    return Math.max(
        0,
        getCumulativeExperienceThreshold(normalizedLevel + 1) -
            getCumulativeExperienceThreshold(normalizedLevel)
    );
};

const getCumulativeExperienceForLevel = (level) => {
    return getCumulativeExperienceThreshold(level);
};

const deriveLadderStateFromExperience = (experiencePoints) => {
    const normalizedExperience = Math.min(
        LADDER_MAX_EXPERIENCE_POINTS,
        Math.max(0, Number(experiencePoints) || 0)
    );
    let level = 1;
    let cumulativeForLevel = 0;

    while (level < LADDER_MAX_LEVEL) {
        const needed = getExperienceRequiredForNextLevel(level);
        if (!needed || normalizedExperience < cumulativeForLevel + needed) {
            break;
        }
        cumulativeForLevel += needed;
        level += 1;
    }

    const experienceForNextLevel = getExperienceRequiredForNextLevel(level);
    return {
        level,
        experiencePoints: normalizedExperience,
        cumulativeForLevel,
        experienceIntoLevel: Math.max(0, normalizedExperience - cumulativeForLevel),
        experienceForNextLevel,
        experienceToNextLevel: experienceForNextLevel
            ? Math.max(0, cumulativeForLevel + experienceForNextLevel - normalizedExperience)
            : 0,
    };
};

// Ladder EXP and ryo for one player's result (ryo rules: services/matchRyo.js). Elite
// encounters double a win's EXP and pay a bounty on top of double ryo. An elite loss costs
// nothing (no EXP, loss, or streak reset) and still pays an ordinary loss's ryo.
const resolveLadderRewardsForResult = ({
    elite = false, eliteBounty = 0, didWin, hasWinner, playerLevel, opponentLevel,
    turns = 0, knockouts = 0, flawless = false,
}) => {
    if (!hasWinner) return { expChange: 0, ryoDelta: 0, ryoParts: [], recordsResult: false };
    const { ryo, parts } = resolveMatchRyo({
        mode: 'ladder', didWin, hasWinner, opponentLevel, turns, knockouts, flawless,
        elite: elite ? { bounty: eliteBounty } : null,
    });
    if (elite && !didWin) return { expChange: 0, ryoDelta: ryo, ryoParts: parts, recordsResult: false };
    const multiplier = elite ? ELITE_ENCOUNTER_REWARD_MULTIPLIER : 1;
    const expChange = resolveLadderExperienceDelta({ playerLevel, opponentLevel, didWin }) * multiplier;
    return { expChange, ryoDelta: ryo, ryoParts: parts, recordsResult: true };
};

const resolveLadderExperienceDelta = ({ playerLevel, opponentLevel, didWin }) => {
    const normalizedPlayerLevel = Math.max(1, Number(playerLevel) || 1);
    const normalizedOpponentLevel = Math.max(1, Number(opponentLevel) || 1);
    const levelDifference = normalizedOpponentLevel - normalizedPlayerLevel;
    let rawDelta = 0;

    if (levelDifference >= 11) {
        rawDelta = didWin ? 600 : 0;
    } else if (levelDifference >= 6) {
        rawDelta = didWin ? 600 : 0;
    } else if (levelDifference >= 3) {
        rawDelta = didWin ? 450 : -25;
    } else if (levelDifference >= 1) {
        rawDelta = didWin ? 350 : -50;
    } else if (levelDifference <= -11) {
        rawDelta = didWin ? 15 : -600;
    } else if (levelDifference <= -6) {
        rawDelta = didWin ? 50 : -450;
    } else if (levelDifference <= -3) {
        rawDelta = didWin ? 150 : -300;
    } else if (levelDifference <= -1) {
        rawDelta = didWin ? 200 : -150;
    } else {
        rawDelta = didWin ? 250 : -75;
    }

    if (rawDelta > 0) {
        return Math.max(15, Math.min(600, rawDelta));
    }
    if (rawDelta < 0 && normalizedPlayerLevel <= 25) {
        return -Math.min(600, Math.round(Math.abs(rawDelta) * 0.5));
    }
    if (rawDelta === 0) {
        return 0;
    }
    return -Math.min(600, Math.abs(rawDelta));
};

const getLevelProgressPercent = (experienceIntoLevel, experienceForNextLevel, level) => {
    const nextLevelCost = Math.max(0, Number(experienceForNextLevel) || 0);
    if (nextLevelCost > 0) {
        const progress = Math.max(0, Number(experienceIntoLevel) || 0);
        return Math.max(6, Math.min(100, Math.round((progress / nextLevelCost) * 100)));
    }
    const normalizedLevel = Math.max(1, Number(level) || 1);
    if (normalizedLevel >= LADDER_MAX_LEVEL) {
        return 100;
    }
    return Math.max(6, Math.min(100, Math.round((normalizedLevel / LADDER_MAX_LEVEL) * 100)));
};

const buildLadderRulesForAdmin = () => {
    const levels = [];
    for (let level = 1; level <= LADDER_MAX_LEVEL; level += 1) {
        const rankInfo = getRankInfoForLevel(level);
        levels.push({
            level,
            cumulativeExperience: getCumulativeExperienceForLevel(level),
            experienceForNextLevel: getExperienceRequiredForNextLevel(level),
            rank: rankInfo.rank,
            rankHatUrl: rankInfo.hatUrl,
        });
    }

    const sortedTiers = cloneLadderRankTiers().sort((left, right) => left.minLevel - right.minLevel);
    return {
        maxLevel: LADDER_MAX_LEVEL,
        maxExperiencePoints: LADDER_MAX_EXPERIENCE_POINTS,
        hokageRequirement: {
            minLevel: 46,
            ladderRank: 1,
            rank: HOKAGE_RANK_INFO.rank,
            rankHatUrl: HOKAGE_RANK_INFO.hatUrl,
        },
        defaults: {
            rankTiers: getDefaultLadderRankTiers()
                .sort((left, right) => left.minLevel - right.minLevel)
                .map((entry, index, tiers) => ({
                    minLevel: entry.minLevel,
                    maxLevel: index < tiers.length - 1 ? tiers[index + 1].minLevel - 1 : LADDER_MAX_LEVEL,
                    rank: entry.rank,
                    rankHatUrl: entry.hatUrl,
                })),
        },
        rankTiers: sortedTiers.map((entry, index) => ({
            minLevel: entry.minLevel,
            maxLevel: index < sortedTiers.length - 1 ? sortedTiers[index + 1].minLevel - 1 : LADDER_MAX_LEVEL,
            rank: entry.rank,
            rankHatUrl: entry.hatUrl,
        })),
        levels,
    };
};

const getRosterCharacterId = (rosterIndex) => {
    const index = Number.parseInt(rosterIndex, 10);
    if (!Number.isInteger(index) || index < 0) {
        return '';
    }
    const character = Array.isArray(charactersData) ? charactersData[index] : null;
    return typeof character?.characterId === 'string' ? character.characterId.trim().toLowerCase() : '';
};

const getRosterCharacterName = (rosterIndex) => {
    const index = Number.parseInt(rosterIndex, 10);
    if (!Number.isInteger(index) || index < 0) {
        return '';
    }
    const character = Array.isArray(charactersData) ? charactersData[index] : null;
    return typeof character?.name === 'string' ? character.name.trim() : '';
};

const teamHasDuplicateCharacters = (team = []) => {
    if (!Array.isArray(team)) {
        return false;
    }
    const seen = new Set();
    return team.some((rosterIndex) => {
        const key = Number.parseInt(rosterIndex, 10);
        if (!Number.isInteger(key)) {
            return false;
        }
        if (seen.has(key)) {
            return true;
        }
        seen.add(key);
        return false;
    });
};

const normalizeCharacterId = (value) =>
    String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

const getCharacterDisplayNameById = (characterId) => {
    const normalizedCharacterId = normalizeCharacterId(characterId);
    if (!normalizedCharacterId) {
        return '';
    }
    const characters = Array.isArray(charactersData) ? charactersData : [];
    const match = characters.find((character) => {
        const candidateId = normalizeCharacterId(
            character?.characterId || character?.id || character?.name || ''
        );
        return candidateId === normalizedCharacterId;
    });
    return typeof match?.name === 'string' && match.name.trim()
        ? match.name.trim()
        : String(characterId || '').trim();
};

const normalizeMissionModeRestriction = (source = {}) => {
    const allowedModes = Array.from(
        new Set(
            normalizeMissionTextList(
                Array.isArray(source.allowed_modes)
                    ? source.allowed_modes
                    : Array.isArray(source.allowedModes)
                        ? source.allowedModes
                        : typeof source.allowed_modes === 'string'
                            ? source.allowed_modes.split(',')
                            : typeof source.allowedModes === 'string'
                                ? source.allowedModes.split(',')
                                : []
            )
                .map((entry) => String(entry || '').trim().toLowerCase())
                .filter((entry) => entry === 'quick' || entry === 'ladder')
        )
    );
    return {
        allowed_modes: allowedModes.length ? allowedModes : ['quick', 'ladder'],
    };
};

const getLegacyLevelRequirement = (value) => {
    const numericValue = Number(value);
    if (Number.isFinite(numericValue) && numericValue > 0) {
        return Math.max(1, Math.floor(numericValue));
    }

    const label = String(value || '').trim().toLowerCase();
    if (!label) {
        return 0;
    }

    const legacyLevelMap = new Map([
        ['academy student', 1],
        ['genin', 6],
        ['chunin', 11],
        ['chuunin', 11],
        ['jounin', 26],
        ['jonin', 26],
        ['joinin', 26],
        ['missing-nin', 16],
        ['missing nin', 16],
        ['anbu', 21],
        ['sannin', 31],
        ['jinchuriki', 36],
        ['jinchuuriki', 36],
        ['akatsuki', 41],
        ['kage', 46],
        ['hokage', 46],
    ]);
    cloneLadderRankTiers().forEach((tier) => {
        const rankLabel = String(tier.rank || '').trim().toLowerCase();
        if (rankLabel) {
            legacyLevelMap.set(rankLabel, tier.minLevel);
            legacyLevelMap.set(rankLabel.replace(/-/g, ' '), tier.minLevel);
        }
    });
    return legacyLevelMap.get(label) || 0;
};

const normalizeMissionProgressEntry = (entry = {}) => {
    const source = entry && typeof entry === 'object' ? entry : {};
    const winStreak = Math.max(
        0,
        Number(
            source.winStreak ??
                source.rickGrimesWinStreak ??
                source.streak ??
                source.consecutiveWins ??
                0
        ) || 0
    );
    const completedAt =
        source.completedAt instanceof Date || typeof source.completedAt === 'string'
            ? source.completedAt
            : source.unlockedAt instanceof Date || typeof source.unlockedAt === 'string'
                ? source.unlockedAt
                : null;
    const updatedAt =
        source.updatedAt instanceof Date || typeof source.updatedAt === 'string'
            ? source.updatedAt
            : null;
    const rawGoalProgress =
        source.goalProgressByIndex && typeof source.goalProgressByIndex === 'object'
            ? source.goalProgressByIndex
            : source.goalProgress && typeof source.goalProgress === 'object'
                ? source.goalProgress
                : {};
    const goalProgressByIndex = {};
    Object.keys(rawGoalProgress).forEach((goalIndex) => {
        const normalizedGoalIndex = String(Number.parseInt(goalIndex, 10));
        if (!normalizedGoalIndex || normalizedGoalIndex === 'NaN') {
            return;
        }
        goalProgressByIndex[normalizedGoalIndex] = normalizeMissionGoalProgressEntry(
            rawGoalProgress[goalIndex]
        );
    });
    return {
        revision: Math.max(0, Number(source.revision) || 0),
        winStreak,
        rickGrimesWinStreak: winStreak,
        completedAt,
        unlockedAt: completedAt,
        updatedAt,
        goalProgressByIndex,
        goalProgress: goalProgressByIndex,
    };
};

const getProgressForMissionRevision = (entry, mission) => {
    const saved = normalizeMissionProgressEntry(entry);
    return saved.completedAt || saved.revision === mission.revision
        ? saved
        : normalizeMissionProgressEntry({ revision: mission.revision });
};

const normalizeMissionGoalProgressEntry = (entry = {}) => {
    const source = entry && typeof entry === 'object' ? entry : {};
    const count = Math.max(0, Number(source.count ?? source.progress ?? 0) || 0);
    const completedAt =
        source.completedAt instanceof Date || typeof source.completedAt === 'string'
            ? source.completedAt
            : null;
    const updatedAt =
        source.updatedAt instanceof Date || typeof source.updatedAt === 'string'
            ? source.updatedAt
            : null;
    return {
        count,
        progress: count,
        completedAt,
        updatedAt,
    };
};

const createDefaultMissionState = () => {
    return {
        progressByMissionId: {},
        progress: {},
        unlockedCharacterIds: [],
    };
};

const normalizeMissionState = (missions = {}) => {
    const source = missions && typeof missions === 'object' ? missions : {};
    const sourceProgress =
        source.progressByMissionId && typeof source.progressByMissionId === 'object'
            ? source.progressByMissionId
            : source.progress && typeof source.progress === 'object'
                ? source.progress
                : {};
    const progressByMissionId = {};
    Object.keys(sourceProgress).forEach((missionId) => {
        const normalizedMissionId = slugifyMissionId(missionId);
        if (!normalizedMissionId) {
            return;
        }
        progressByMissionId[normalizedMissionId] = normalizeMissionProgressEntry(
            sourceProgress[missionId]
        );
    });
    const unlockedCharacterIds = new Set(
        (Array.isArray(source.unlockedCharacterIds) ? source.unlockedCharacterIds : [])
            .map((entry) => normalizeCharacterId(entry))
            .filter(Boolean)
    );
    return {
        progressByMissionId,
        progress: progressByMissionId,
        unlockedCharacterIds: Array.from(unlockedCharacterIds),
    };
};

const normalizeMissionTextList = (entries = []) =>
    (Array.isArray(entries) ? entries : [])
        .map((entry) => {
            if (typeof entry === 'string') {
                return entry.trim();
            }
            if (entry && typeof entry === 'object') {
                return typeof entry.text === 'string' && entry.text.trim()
                    ? entry.text.trim()
                    : typeof entry.value === 'string' && entry.value.trim()
                        ? entry.value.trim()
                        : typeof entry.label === 'string' && entry.label.trim()
                            ? entry.label.trim()
                            : '';
            }
            return '';
        })
        .filter(Boolean);

// Goal types that count something in a battle, beyond the win goals:
//   win_matches_against_any  win against a team with any of character_ids
//   kill_enemies             defeat enemies (by any of character_ids, if set; of group character_tag, if set)
//   heal_allies              times your characters are healed
//   heal_health              health your characters regain from heals
//   use_anti_heal            statuses landed on enemies that stop or cut their healing
//   use_skill_class          skills of one class used (physical, chakra...)
const MISSION_COUNT_GOAL_TYPES = [
    'win_matches_against_any', 'kill_enemies', 'heal_allies', 'heal_health',
    'use_anti_heal', 'use_skill_class',
];
const MISSION_TAG_GOAL_TYPES = [
    'win_matches_tag', 'win_matches_against_tag', 'win_matches_all_team_tag', 'win_matches_tag_members',
];
const capitalizeWord = (value) => String(value || '').charAt(0).toUpperCase() + String(value || '').slice(1);

// The sentence players see for a goal. Pages that don't know a goal type show this instead.
const describeMissionGoal = (goal) => {
    const wins = Math.max(0, Number(goal?.wins) || 0);
    const anyOf = (names) => (Array.isArray(names) ? names : []).filter(Boolean).join(' or ');
    switch (goal?.type) {
        case 'reach_rank': return `Reach rank ${goal.rank}.`;
        case 'win_matches': return `Win ${wins} battles${goal.character_name ? ` with ${goal.character_name}` : ''}.`;
        case 'win_streak': return `Win ${wins} battles in a row${goal.character_name ? ` with ${goal.character_name}` : ''}.`;
        case 'win_matches_same_team':
            return `Win ${wins} battles with ${anyOf(goal.character_names).replace(' or ', ' and ')} on the same team.`;
        case 'win_matches_any': return `Win ${wins} battles with ${goal.character_name || anyOf(goal.character_names)}.`;
        case 'win_streak_any': return `Win ${wins} battles in a row with ${goal.character_name || anyOf(goal.character_names)}.`;
        case 'win_matches_tag': return `Win ${wins} battles with ${goal.character_name || goal.character_tag}.`;
        case 'win_matches_against_tag': return `Win ${wins} battles against a team with ${goal.character_name || goal.character_tag}.`;
        case 'win_matches_all_team_tag':
            return `Win ${wins} battles with all three teammates from ${goal.character_name || goal.character_tag}.`;
        case 'win_matches_tag_members':
            return `Earn ${wins} winning-team credits with ${goal.character_name || goal.character_tag} (one per teammate).`;
        case 'win_matches_against_any': return `Win ${wins} battles against ${goal.character_name}.`;
        case 'kill_enemies':
            return `Kill ${wins} ${goal.target_name || 'enemies'}${goal.character_name ? ` with ${goal.character_name}` : ''}.`;
        case 'heal_allies': return `Heal allies ${wins} times.`;
        case 'heal_health': return `Heal ${wins} health.`;
        case 'use_anti_heal': return `Use ${wins} anti-heal effects.`;
        case 'use_skill_class': return `Use ${wins} ${capitalizeWord(goal.skill_class)} skills.`;
        case 'use_skill':
            return goal.skill_ids
                ? `Use ${goal.skill_name || 'these skills'} ${wins} times.`
                : `Use ${goal.character_name ? `${goal.character_name}'s ` : ''}"${goal.skill_name || goal.skill_id}" ${wins} times.`;
        default: return goal?.text || '';
    }
};

const normalizeMissionGoalEntry = (entry = {}, index = 0) => {
    if (typeof entry === 'string') {
        const text = entry.trim();
        if (!text) {
            return null;
        }

        const reachRankMatch = text.match(/^Reach\s+rank\s+(\d+)(?:\.\s*\(0\/\d+\))?$/i);
        if (reachRankMatch) {
            const rank = Math.max(0, Number(reachRankMatch[1]) || 0);
            return rank
                ? {
                      type: 'reach_rank',
                      rank,
                  }
                : null;
        }

        const winMatchesAnyMatch = text.match(
            /^Win\s+(\d+)\s+matches?\s+with\s+(.+?)\s+or\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i
        );
        if (winMatchesAnyMatch) {
            const wins = Math.max(0, Number(winMatchesAnyMatch[1]) || 0);
            const firstCharacterName = winMatchesAnyMatch[2].trim();
            const secondCharacterName = winMatchesAnyMatch[3].trim();
            const firstCharacterId = normalizeCharacterId(firstCharacterName);
            const secondCharacterId = normalizeCharacterId(secondCharacterName);
            if (!wins || !firstCharacterId || !secondCharacterId) {
                return null;
            }
            return {
                type: 'win_matches_any',
                character_ids: [firstCharacterId, secondCharacterId],
                character_names: [firstCharacterName, secondCharacterName],
                wins,
            };
        }

        const winMatchesMatch = text.match(/^Win\s+(\d+)\s+matches?\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i);
        if (winMatchesMatch) {
            const wins = Math.max(0, Number(winMatchesMatch[1]) || 0);
            const characterName = winMatchesMatch[2].trim();
            const characterId = normalizeCharacterId(characterName);
            return {
                type: 'win_matches',
                character_id: characterId,
                character_name: characterName,
                wins,
            };
        }

        const winStreakAnyMatch = text.match(
            /^Win\s+(\d+)\s+battles?\s+in\s+a\s+row\s+with\s+(.+?)\s+or\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i
        );
        if (winStreakAnyMatch) {
            const wins = Math.max(0, Number(winStreakAnyMatch[1]) || 0);
            const firstCharacterName = winStreakAnyMatch[2].trim();
            const secondCharacterName = winStreakAnyMatch[3].trim();
            const firstCharacterId = normalizeCharacterId(firstCharacterName);
            const secondCharacterId = normalizeCharacterId(secondCharacterName);
            if (!wins || !firstCharacterId || !secondCharacterId) {
                return null;
            }
            return {
                type: 'win_streak_any',
                character_ids: [firstCharacterId, secondCharacterId],
                character_names: [firstCharacterName, secondCharacterName],
                wins,
            };
        }

        const winStreakMatch = text.match(
            /^Win\s+(\d+)\s+battles?\s+in\s+a\s+row\s+with\s+(.+?)(?:\.\s*\(0\/\d+\))?$/i
        );
        if (winStreakMatch) {
            const wins = Math.max(0, Number(winStreakMatch[1]) || 0);
            const characterName = winStreakMatch[2].trim();
            const characterId = normalizeCharacterId(characterName);
            return {
                type: 'win_streak',
                character_id: characterId,
                character_name: characterName,
                wins,
            };
        }

        const winSameTeamMatch = text.match(
            /^Win\s+(\d+)\s+games?\s+with\s+(.+?)\s+and\s+(.+?)\s+on\s+the\s+same\s+team(?:\.\s*\(0\/\d+\))?$/i
        );
        if (winSameTeamMatch) {
            const wins = Math.max(0, Number(winSameTeamMatch[1]) || 0);
            const firstCharacterName = winSameTeamMatch[2].trim();
            const secondCharacterName = winSameTeamMatch[3].trim();
            const firstCharacterId = normalizeCharacterId(firstCharacterName);
            const secondCharacterId = normalizeCharacterId(secondCharacterName);
            if (!wins || !firstCharacterId || !secondCharacterId) {
                return null;
            }
            return {
                type: 'win_matches_same_team',
                character_ids: [firstCharacterId, secondCharacterId],
                character_names: [firstCharacterName, secondCharacterName],
                wins,
            };
        }

        return {
            type: 'text',
            text,
        };
    }

    const source = entry && typeof entry === 'object' ? entry : {};
    const type = String(source.type || source.goalType || source.kind || 'text')
        .trim()
        .toLowerCase();
    const normalizedType =
        type === 'win_matches' || type === 'win_match' || type === 'match_wins'
            ? 'win_matches'
            : type === 'win_streak' || type === 'streak'
                ? 'win_streak'
                : type === 'reach_rank' || type === 'rank' || type === 'reach_level'
                    ? 'reach_rank'
                    : type === 'win_matches_same_team' ||
                        type === 'same_team_wins' ||
                        type === 'same_team'
                        ? 'win_matches_same_team'
                    : type === 'win_streak_any' || type === 'streak_any' || type === 'win_streak_either'
                        ? 'win_streak_any'
                    : type === 'win_matches_any' || type === 'match_wins_any' || type === 'win_matches_either'
                        ? 'win_matches_any'
                    : ['win_matches_tag', 'win_matches_against_tag',
                        'win_matches_all_team_tag', 'win_matches_tag_members'].includes(type)
                        ? type
                    : type === 'use_skill' || type === 'skill_uses' || type === 'use_skill_times'
                        ? 'use_skill'
                    : MISSION_COUNT_GOAL_TYPES.includes(type)
                        ? type
                : 'text';

    if (normalizedType === 'win_matches' || normalizedType === 'win_streak') {
        const wins = Math.max(
            0,
            Number(source.wins ?? source.count ?? source.target ?? source.goal ?? 0) || 0
        );
        const characterId = normalizeCharacterId(
            source.character_id ?? source.characterId ?? source.character ?? source.target_character
        );
        const characterName = String(
            source.character_name ?? source.characterName ?? getCharacterDisplayNameById(characterId)
        ).trim();
        if (!wins) {
            return null;
        }
        return {
            type: normalizedType,
            character_id: characterId,
            character_name: characterName || getCharacterDisplayNameById(characterId),
            wins,
        };
    }

    if (normalizedType === 'reach_rank') {
        const rank = Math.max(
            0,
            Number(source.rank ?? source.level ?? source.target ?? source.goal ?? source.value ?? 0) || 0
        );
        if (!rank) {
            return null;
        }
        return {
            type: 'reach_rank',
            rank,
        };
    }

    if (normalizedType === 'win_matches_same_team') {
        const wins = Math.max(
            0,
            Number(source.wins ?? source.count ?? source.target ?? source.goal ?? 0) || 0
        );
        const characterIds = normalizeMissionTextList(
            Array.isArray(source.character_ids)
                ? source.character_ids
                : [
                      source.character_id ?? source.characterId ?? source.character ?? '',
                      source.teammate_character_id ??
                          source.teammateCharacterId ??
                          source.character_two_id ??
                          source.characterTwoId ??
                          '',
                  ]
        ).map((value) => normalizeCharacterId(value));
        const uniqueCharacterIds = Array.from(new Set(characterIds.filter(Boolean))).slice(0, 2);
        if (!wins || uniqueCharacterIds.length < 2) {
            return null;
        }
        const rawCharacterNames = Array.isArray(source.character_names)
            ? source.character_names
            : [
                  source.character_name ?? source.characterName ?? '',
                  source.teammate_character_name ??
                      source.teammateCharacterName ??
                      source.character_two_name ??
                      source.characterTwoName ??
                      '',
              ];
        const characterNames = uniqueCharacterIds.map((characterId, idx) => {
            const providedName = String(rawCharacterNames[idx] ?? '').trim();
            return providedName || getCharacterDisplayNameById(characterId);
        });
        return {
            type: 'win_matches_same_team',
            character_ids: uniqueCharacterIds,
            character_names: characterNames,
            wins,
        };
    }

    if (normalizedType === 'win_streak_any') {
        const wins = Math.max(
            0,
            Number(source.wins ?? source.count ?? source.target ?? source.goal ?? 0) || 0
        );
        const characterIds = normalizeMissionTextList(
            Array.isArray(source.character_ids) ? source.character_ids : []
        ).map((value) => normalizeCharacterId(value));
        const uniqueCharacterIds = Array.from(new Set(characterIds.filter(Boolean)));
        if (!wins || uniqueCharacterIds.length < 2) {
            return null;
        }
        const rawCharacterNames = Array.isArray(source.character_names) ? source.character_names : [];
        const characterNames = uniqueCharacterIds.map((characterId, idx) => {
            const providedName = String(rawCharacterNames[idx] ?? '').trim();
            return providedName || getCharacterDisplayNameById(characterId);
        });
        const groupLabel = String(source.character_name ?? source.group_label ?? '').trim();
        return {
            type: 'win_streak_any',
            character_ids: uniqueCharacterIds,
            character_names: characterNames,
            ...(groupLabel ? { character_name: groupLabel } : {}),
            wins,
        };
    }

    if (normalizedType === 'win_matches_any') {
        const wins = Math.max(
            0,
            Number(source.wins ?? source.count ?? source.target ?? source.goal ?? 0) || 0
        );
        const characterIds = normalizeMissionTextList(
            Array.isArray(source.character_ids) ? source.character_ids : []
        ).map((value) => normalizeCharacterId(value));
        const uniqueCharacterIds = Array.from(new Set(characterIds.filter(Boolean)));
        if (!wins || uniqueCharacterIds.length < 2) {
            return null;
        }
        const rawCharacterNames = Array.isArray(source.character_names) ? source.character_names : [];
        const characterNames = uniqueCharacterIds.map((characterId, idx) => {
            const providedName = String(rawCharacterNames[idx] ?? '').trim();
            return providedName || getCharacterDisplayNameById(characterId);
        });
        const groupLabel = String(source.character_name ?? source.group_label ?? '').trim();
        return {
            type: 'win_matches_any',
            character_ids: uniqueCharacterIds,
            character_names: characterNames,
            ...(groupLabel ? { character_name: groupLabel } : {}),
            wins,
        };
    }

    if (['win_matches_tag', 'win_matches_against_tag',
        'win_matches_all_team_tag', 'win_matches_tag_members'].includes(normalizedType)) {
        const wins = Math.max(0, Number(source.wins ?? source.count ?? source.target ?? 0) || 0);
        const characterTag = String(source.character_tag ?? source.characterTag ?? '').trim().toLowerCase();
        if (!wins || !characterTag) return null;
        return {
            type: normalizedType,
            character_tag: characterTag,
            character_name: String(source.character_name ?? source.characterName ?? '').trim(),
            wins,
        };
    }

    if (normalizedType === 'use_skill') {
        const wins = Math.max(
            0,
            Number(source.wins ?? source.count ?? source.target ?? source.goal ?? 0) || 0
        );
        // One skill (skill_id) or any of several (skill_ids), e.g. every Rasengan.
        const skillIds = Array.from(new Set([
            source.skill_id ?? source.skillId ?? '',
            ...(Array.isArray(source.skill_ids) ? source.skill_ids : []),
        ].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)));
        const characterId = normalizeCharacterId(
            source.character_id ?? source.characterId ?? source.character ?? ''
        );
        const characterName = String(
            source.character_name ?? source.characterName ?? getCharacterDisplayNameById(characterId)
        ).trim();
        const skillName = String(source.skill_name ?? source.skillName ?? '').trim();
        if (!wins || !skillIds.length) {
            return null;
        }
        return {
            type: 'use_skill',
            skill_id: skillIds[0],
            ...(skillIds.length > 1 ? { skill_ids: skillIds } : {}),
            skill_name: skillName,
            character_id: characterId,
            character_name: characterName || getCharacterDisplayNameById(characterId),
            wins,
        };
    }

    if (MISSION_COUNT_GOAL_TYPES.includes(normalizedType)) {
        const wins = Math.max(0, Number(source.wins ?? source.count ?? source.target ?? 0) || 0);
        if (!wins) return null;
        const characterIds = Array.from(new Set(normalizeMissionTextList(
            Array.isArray(source.character_ids) ? source.character_ids : []
        ).map((value) => normalizeCharacterId(value)).filter(Boolean)));
        const characterName = String(source.character_name ?? source.characterName ?? '').trim();
        if (normalizedType === 'win_matches_against_any') {
            if (!characterIds.length) return null;
            return { type: normalizedType, character_ids: characterIds,
                character_name: characterName || characterIds.map(getCharacterDisplayNameById).join(' or '), wins };
        }
        if (normalizedType === 'kill_enemies') {
            const characterTag = String(source.character_tag ?? source.characterTag ?? '').trim().toLowerCase();
            return {
                type: normalizedType, wins,
                ...(characterIds.length ? { character_ids: characterIds,
                    character_name: characterName || characterIds.map(getCharacterDisplayNameById).join(' or ') } : {}),
                ...(characterTag ? { character_tag: characterTag,
                    target_name: String(source.target_name ?? source.targetName ?? '').trim() || characterTag } : {}),
            };
        }
        if (normalizedType === 'use_skill_class') {
            const skillClass = String(source.skill_class ?? source.skillClass ?? '').toLowerCase().replace(/[^a-z]/g, '');
            if (!skillClass) return null;
            return { type: normalizedType, skill_class: skillClass, wins };
        }
        return { type: normalizedType, wins };
    }

    const text = normalizeMissionTextList([
        source.text ?? source.value ?? source.label ?? source.description ?? '',
    ])[0];
    if (!text) {
        return null;
    }
    return {
        type: 'text',
        text,
    };
};

const normalizeMissionGoalList = (entries = []) =>
    (Array.isArray(entries) ? entries : [])
        .map((entry, index) => normalizeMissionGoalEntry(entry, index))
        .filter(Boolean)
        .map((goal) => (goal.type === 'text' ? goal : { ...goal, summary: describeMissionGoal(goal) }));

const slugifyMissionId = (value) =>
    String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

const normalizeMissionCatalogEntry = (mission = {}, index = 0) => {
    const source = mission && typeof mission === 'object' ? mission : {};
    const missionTitle =
        typeof source.title === 'string' && source.title.trim()
            ? source.title.trim()
            : typeof source.name === 'string' && source.name.trim()
                ? source.name.trim()
                : `Mission ${index + 1}`;
    const missionId = slugifyMissionId(
        typeof source.missionId === 'string' && source.missionId.trim()
            ? source.missionId.trim()
            : missionTitle
    ) || `mission-${index + 1}`;
    const levelRequirement = Math.max(
        0,
        Number(
            source.level_requirement ??
                source.levelRequirement ??
                source.rank_requirement?.level ??
                source.rankRequirement?.level ??
                getLegacyLevelRequirement(source.rank)
        ) || 0
    );
    const rewardCharacterId = normalizeCharacterId(
        source.reward_character ??
            source.rewardCharacter ??
            source.rewardCharacterId ??
            source.reward_character_id
    );
    const rewardCharacterIds = Array.from(new Set([
        rewardCharacterId,
        ...(Array.isArray(source.reward_characters) ? source.reward_characters : []),
    ].map((id) => normalizeCharacterId(id)).filter(Boolean)));
    const winStreakCharacterId = normalizeCharacterId(
        source.win_streak?.character_id ??
            source.winStreak?.characterId ??
            source.win_streak_character_id ??
            source.winStreakCharacterId
    );
    const winStreakWins = Math.max(
        0,
        Number(
            source.win_streak?.wins ??
                source.winStreak?.wins ??
                source.win_streak_wins ??
                source.winStreakWins ??
                (winStreakCharacterId ? 1 : 0)
        ) || 0
    );
    const modeRestriction = normalizeMissionModeRestriction(
        source.mode_restriction || source.modeRestriction || {}
    );
    const requirementNotes = normalizeMissionTextList(
        source.requirements || source.requirementNotes || source.notes
    );
    const goals = normalizeMissionGoalList(source.goals || source.objectives);
    const legacyGoalCharacterId = normalizeCharacterId(
        source.character_used ??
            source.characterUsed ??
            source.characterUsedId ??
            source.character_used_id
    );
    if (
        legacyGoalCharacterId &&
        !goals.some(
            (goal) =>
                goal &&
                goal.type === 'win_streak' &&
                normalizeCharacterId(goal.character_id) === legacyGoalCharacterId
        )
    ) {
        goals.push({
            type: 'win_streak',
            character_id: legacyGoalCharacterId,
            character_name: getCharacterDisplayNameById(legacyGoalCharacterId),
            wins: Math.max(1, winStreakWins),
        });
    }
    return {
        missionId,
        title: missionTitle,
        revision: Math.max(0, Number(source.revision) || 0),
        level_requirement: levelRequirement,
        // Hidden in the ACP Mission Editor: only staff see it on the Missions page.
        hidden: source.hidden === true,
        mission_rank: ['dc', 'b', 'a', 's'].includes(String(source.mission_rank || '').toLowerCase())
            ? String(source.mission_rank).toLowerCase() : '',
        rank: levelRequirement ? String(levelRequirement) : '',
        reward_character: rewardCharacterId,
        reward_characters: rewardCharacterIds,
        reward_character_name: getCharacterDisplayNameById(rewardCharacterId),
        reward: typeof source.reward === 'string' ? source.reward.trim() : '',
        mode_restriction: modeRestriction,
        win_streak: {
            character_id: winStreakCharacterId,
            character_name: getCharacterDisplayNameById(winStreakCharacterId),
            wins: winStreakWins,
        },
        image: typeof source.image === 'string' ? source.image.trim() : '',
        imageAlt:
            typeof source.imageAlt === 'string' && source.imageAlt.trim()
                ? source.imageAlt.trim()
                : `${missionTitle} mission artwork`,
        characterName: typeof source.characterName === 'string' ? source.characterName.trim() : '',
        portrait: typeof source.portrait === 'string' ? source.portrait.trim() : '',
        portraitAlt:
            typeof source.portraitAlt === 'string' && source.portraitAlt.trim()
                ? source.portraitAlt.trim()
                : `${missionTitle} portrait`,
        requirements: requirementNotes,
        // Missions that must be finished before this one counts any progress.
        required_mission_ids: Array.from(new Set(normalizeMissionTextList(
            Array.isArray(source.required_mission_ids) ? source.required_mission_ids : []
        ).map(slugifyMissionId).filter((id) => id && id !== missionId))),
        // Battles with any of these characters on the player's team count nothing for this mission.
        excluded_character_ids: Array.from(new Set(normalizeMissionTextList(
            Array.isArray(source.excluded_character_ids) ? source.excluded_character_ids : []
        ).map((value) => normalizeCharacterId(value)).filter(Boolean))),
        excluded_label: String(source.excluded_label ?? '').trim(),
        goals,
        sortOrder: Number.isFinite(Number(source.sortOrder)) ? Number(source.sortOrder) : index + 1,
    };
};

const repairLegacyMissionGoals = (mission = {}) => {
    const source = mission && typeof mission === 'object' ? mission : {};
    const missionId = slugifyMissionId(source.missionId || source.title);
    const goals = Array.isArray(source.goals) ? source.goals : source.objectives;
    if (missionId === 'survival' && Array.isArray(goals)) {
        const hasLockedKabutoGoal = goals.some(
            (goal) => goal?.type === 'win_streak' &&
                normalizeCharacterId(goal.character_id) === 'yakushi-kabuto'
        );
        if (hasLockedKabutoGoal) {
            return {
                ...source,
                goals: goals.map((goal) =>
                    goal?.type === 'win_streak' && normalizeCharacterId(goal.character_id) === 'yakushi-kabuto'
                        ? { type: 'win_streak_any', character_ids: [
                            'uzumaki-naruto', 'haruno-sakura', 'uchiha-sasuke',
                        ], wins: 4 }
                        : goal
                ),
            };
        }
    }
    const hasSelfLockedRainGoal = Array.isArray(goals) && goals.some(
        (goal) => goal?.type === 'win_matches_any' &&
            Array.isArray(goal.character_ids) && goal.character_ids.length === 1 &&
            normalizeCharacterId(goal.character_ids[0]) === 'rokushou-aoi'
    );
    if (missionId === 'the-theft-plan' &&
        normalizeCharacterId(source.reward_character) === 'rokushou-aoi' &&
        (hasSelfLockedRainGoal || (Array.isArray(goals) && goals.length === 0))) {
        return {
            ...source,
            goals: [{ type: 'win_matches_any', character_ids: ['oboro', 'shigure'], wins: 25 }],
        };
    }
    return source;
};

const normalizeMissionCatalog = (missions = []) => {
    const seen = new Set();
    return (Array.isArray(missions) ? missions : [])
        .map((mission, index) => normalizeMissionCatalogEntry(repairLegacyMissionGoals(mission), index))
        .filter((mission) => mission.missionId && mission.title)
        .map((mission) => {
            let nextMissionId = mission.missionId;
            let duplicateIndex = 2;
            while (seen.has(nextMissionId)) {
                nextMissionId = `${mission.missionId}-${duplicateIndex}`;
                duplicateIndex += 1;
            }
            seen.add(nextMissionId);
            return {
                ...mission,
                missionId: nextMissionId,
            };
        })
        .sort((a, b) => {
            const sortDelta = Number(a.sortOrder || 0) - Number(b.sortOrder || 0);
            if (sortDelta !== 0) {
                return sortDelta;
            }
            return String(a.title).localeCompare(String(b.title));
        });
};

const cloneMissionCatalog = (missions = []) =>
    normalizeMissionCatalog(
        (Array.isArray(missions) ? missions : []).map((mission) => ({
            ...mission,
            mode_restriction: mission?.mode_restriction
                ? {
                      allowed_modes: Array.isArray(mission.mode_restriction.allowed_modes)
                          ? mission.mode_restriction.allowed_modes.slice()
                          : [],
                  }
                : undefined,
            win_streak: mission?.win_streak
                ? {
                      character_id:
                          typeof mission.win_streak.character_id === 'string'
                              ? mission.win_streak.character_id
                              : '',
                      wins: Number(mission.win_streak.wins) || 0,
                  }
                : undefined,
            requirements: Array.isArray(mission?.requirements) ? mission.requirements.slice() : [],
            goals: Array.isArray(mission?.goals) ? mission.goals.slice() : [],
        }))
    );

const getDefaultMissionCatalog = () => cloneMissionCatalog(DEFAULT_MISSION_CATALOG);
const getMissionRewardCharacterIds = (mission) => Array.from(new Set([
    mission?.reward_character,
    ...(Array.isArray(mission?.reward_characters) ? mission.reward_characters : []),
].map((id) => normalizeCharacterId(id)).filter(Boolean)));
const getMissionForRewardCharacterId = (catalog, characterId) =>
    (Array.isArray(catalog) ? catalog : []).find((mission) =>
        getMissionRewardCharacterIds(mission).includes(characterId));

// Version 6 (December 2026), changing only what it names:
// - Hokage Hiruzen's "The God of the Shinobi" becomes "Leaf Village Overseer" (same ID, so
//   progress is kept); the title now belongs to the new Sandaime Hokage mission.
// - "Team 7 Fights as a Team" needs level 21.
// - The Forest of Death goals name Teams 9 and 10 correctly (same people, same order).
// - Adds the new missions, except any whose ID is already taken.
const FOREST_OF_DEATH_TEAM_FIXES = {
    'exam-team-8': { character_tag: 'team-8', character_name: 'Team 8 (Kiba, Shino, Hinata)' },
    'exam-team-9': { character_tag: 'team-10', character_name: 'Team 10 (Shikamaru, Chouji, Ino)' },
    'exam-team-10': { character_tag: 'team-9', character_name: 'Team 9 (Lee, Neji, Tenten)' },
};
const applyMissionCatalogVersion6 = (catalog, defaultCatalog) => {
    const updated = catalog.map((mission) => {
        if (mission.missionId === 'the-god-of-the-shinobi' && mission.title === 'The God of the Shinobi') {
            return { ...mission, title: 'Leaf Village Overseer',
                imageAlt: mission.imageAlt === 'The God of the Shinobi mission artwork'
                    ? 'Leaf Village Overseer mission artwork' : mission.imageAlt };
        }
        if (mission.missionId === 'team-7-fights-as-a-team') {
            return { ...mission, level_requirement: 21, rank: '21' };
        }
        if (mission.missionId === 'chuunin-exam-the-forest-of-death') {
            return { ...mission, goals: (mission.goals || []).map((goal) =>
                goal?.type === 'win_matches_all_team_tag' && FOREST_OF_DEATH_TEAM_FIXES[goal.character_tag]
                    ? { ...goal, ...FOREST_OF_DEATH_TEAM_FIXES[goal.character_tag] } : goal) };
        }
        return mission;
    });
    const known = new Set(updated.map((mission) => mission.missionId));
    const lastSortOrder = updated.reduce((max, mission) => Math.max(max, Number(mission.sortOrder) || 0), 0);
    const added = defaultCatalog
        .filter((mission) => NEW_MISSION_IDS_V6.includes(mission.missionId) && !known.has(mission.missionId))
        .map((mission, index) => ({ ...mission, sortOrder: lastSortOrder + index + 1 }));
    return normalizeMissionCatalog([...updated, ...added]);
};

const resolveMissionCatalogState = (storedState, defaultCatalog = getDefaultMissionCatalog()) => {
    if (!storedState || !Array.isArray(storedState.missions)) {
        return { missions: defaultCatalog, migrate: false };
    }
    if (!(Number(storedState.catalogVersion) >= 2)) {
        return { missions: defaultCatalog, migrate: true };
    }
    let catalog = normalizeMissionCatalog(storedState.missions);
    if (!(Number(storedState.catalogVersion) >= 3)) {
        const changedIds = new Set([
            'duty-of-a-sensei', 'a-dishonored-shinobi', 'hidden-hunter',
            'devotion', 'the-shipping-magnate', 'team-7-fights-as-a-team',
            'the-god-of-the-shinobi',
        ]);
        const defaultsById = new Map(defaultCatalog.map((mission) => [mission.missionId, mission]));
        catalog = catalog.map((mission) => {
            if (!changedIds.has(mission.missionId)) return mission;
            const updated = defaultsById.get(mission.missionId);
            if (!updated) return mission;
            return {
                ...mission,
                goals: updated.goals,
                level_requirement: updated.level_requirement,
                mission_rank: updated.mission_rank,
                revision: updated.revision,
            };
        });
    }
    if (!(Number(storedState.catalogVersion) >= 4)) {
        const known = new Set(catalog.map((mission) => mission.missionId));
        catalog.push(...defaultCatalog.filter((mission) => !known.has(mission.missionId) &&
            mission.sortOrder > 11 && !NEW_MISSION_IDS_V6.includes(mission.missionId)));
    }
    if (!(Number(storedState.catalogVersion) >= 5)) {
        // Version 5 adds only The Yellow Flash, so missions an admin removed stay removed.
        const known = new Set(catalog.map((mission) => mission.missionId));
        catalog.push(...defaultCatalog.filter((mission) => !known.has(mission.missionId) &&
            mission.missionId === 'the-yellow-flash'));
    }
    if (!(Number(storedState.catalogVersion) >= 6)) {
        catalog = applyMissionCatalogVersion6(catalog, defaultCatalog);
    }
    if (!(Number(storedState.catalogVersion) >= LAUNCH_MISSION_CATALOG_VERSION)) {
        return { missions: catalog, migrate: true };
    }
    return { missions: catalog, migrate: false };
};

const getStoredMissionCatalog = async () => {
    const defaultCatalog = getDefaultMissionCatalog();
    if (!appStateCollection) {
        missionCatalogCache = defaultCatalog;
        return defaultCatalog;
    }

    const storedState = await appStateCollection.findOne({ key: MISSION_CATALOG_STATE_KEY });
    const resolved = resolveMissionCatalogState(storedState, defaultCatalog);
    if (resolved.migrate) {
        await appStateCollection.updateOne(
            { key: MISSION_CATALOG_STATE_KEY },
            { $set: {
                key: MISSION_CATALOG_STATE_KEY,
                catalogVersion: LAUNCH_MISSION_CATALOG_VERSION,
                missions: resolved.missions,
                updatedAt: new Date(),
                updatedBy: 'launch-roster-migration',
            } },
            { upsert: true }
        );
        missionCatalogCache = resolved.missions;
        return resolved.missions;
    }

    missionCatalogCache = resolved.missions;
    return resolved.missions;
};

const saveMissionCatalog = async (missions, updatedBy) => {
    const normalizedCatalog = normalizeMissionCatalog(missions);
    if (!normalizedCatalog.length) {
        throw new Error('At least one mission is required.');
    }

    if (appStateCollection) {
        await appStateCollection.updateOne(
            { key: MISSION_CATALOG_STATE_KEY },
            {
                $set: {
                    key: MISSION_CATALOG_STATE_KEY,
                    catalogVersion: LAUNCH_MISSION_CATALOG_VERSION,
                    missions: normalizedCatalog,
                    updatedAt: new Date(),
                    updatedBy: updatedBy || '',
                },
            },
            { upsert: true }
        );
    }

    missionCatalogCache = normalizedCatalog;
    return normalizedCatalog;
};

const getMissionLockedCharacterIds = async () => {
    const catalog = missionCatalogCache && Array.isArray(missionCatalogCache)
        ? missionCatalogCache
        : await getStoredMissionCatalog();
    const locked = new Set((Array.isArray(catalog) ? catalog : [])
        .flatMap(getMissionRewardCharacterIds));
    // Black Market characters stay locked until bought with Blood.
    BLACK_MARKET_CHARACTER_IDS.forEach((id) => locked.add(id));
    // Also lock any character that has requiredMissionId set directly on the character
    (Array.isArray(charactersData) ? charactersData : []).forEach((character) => {
        if (character && typeof character.requiredMissionId === 'string' && character.requiredMissionId.trim()) {
            const id = normalizeCharacterId(character.characterId);
            if (id) locked.add(id);
        }
    });
    return locked;
};

const profileHasUnlockedCharacter = (profile, characterId, lockedCharacterIds = new Set()) => {
    const normalizedCharacterId =
        typeof characterId === 'string' ? normalizeCharacterId(characterId) : '';
    if (!normalizedCharacterId) {
        return true;
    }
    if (!lockedCharacterIds.has(normalizedCharacterId)) {
        return true;
    }
    const missions = profile && typeof profile.missions === 'object' ? profile.missions : {};
    const unlocked = new Set(
        (Array.isArray(missions.unlockedCharacterIds) ? missions.unlockedCharacterIds : [])
            .map((entry) => normalizeCharacterId(entry))
            .filter(Boolean)
    );
    if (unlocked.has(normalizedCharacterId)) {
        return true;
    }
    // Check requiredMissionId completion directly on character data
    const characterEntry = (Array.isArray(charactersData) ? charactersData : [])
        .find((c) => normalizeCharacterId(c && c.characterId) === normalizedCharacterId);
    const requiredMissionId = characterEntry && typeof characterEntry.requiredMissionId === 'string'
        ? characterEntry.requiredMissionId.trim()
        : '';
    if (requiredMissionId) {
        const progressByMissionId =
            missions.progressByMissionId && typeof missions.progressByMissionId === 'object'
                ? missions.progressByMissionId
                : {};
        const missionProgress = progressByMissionId[requiredMissionId];
        if (missionProgress && missionProgress.completedAt) {
            return true;
        }
    }
    return false;
};

const RETIRED_ACCESS = Object.freeze({ visibility: 'hidden', unlockMode: 'retired', hidden: true, unlocked: false, retired: true });
const getCharacterAvailability = ({ policies, user, profile, characterId, lockedCharacterIds }) => {
    if (isRetiredCharacter(findRosterCharacter(characterId))) return RETIRED_ACCESS;
    const role = String(user?.role || 'player').trim().toLowerCase();
    const staffBypass = ['admin', 'global_moderator', 'moderator'].includes(role);
    return evaluateAccess({
        policies, characterId, role,
        supporterTier: getSupporterTier(user),
        inheritedUnlocked: staffBypass ||
            profileHasUnlockedCharacter(profile, characterId, lockedCharacterIds),
    });
};

// Characters hidden from players in Character Access (staff-only tests), and characters in
// Jonin+ early access. Players never meet them by chance: bots don't field them, the Tower doesn't
// offer or fight them, and ladder and war refuse them.
const getPlayerHiddenCharacterIds = async () => {
    const policies = await characterRankAccess.getPolicies();
    return new Set(Object.keys(policies || {}).filter((characterId) =>
        evaluateAccess({ policies, characterId, role: 'player' }).hidden));
};

// Characters set to "Jonin+ early access" in Character Access.
const getEarlyAccessCharacterIds = async () => {
    const policies = await characterRankAccess.getPolicies();
    return new Set(Object.keys(policies || {}).filter((characterId) =>
        evaluateAccess({ policies, characterId, role: 'player' }).earlyAccess));
};
// Early access is for casual play: quick and private battles, never ladder or war.
const EARLY_ACCESS_MODES = ['quick', 'private'];
// The reason a team can't queue in this mode because of an early access character, or ''.
const earlyAccessModeRefusal = (team, mode, earlyAccessIds) => {
    const character = findPlayerHiddenCharacterInTeam(team, earlyAccessIds);
    if (!character || EARLY_ACCESS_MODES.includes(mode)) return '';
    return `${character.name || character.characterId} is in early access, so they can only be used in quick and private battles.`;
};

const findPlayerHiddenCharacterInTeam = (team, hiddenIds) => {
    if (!hiddenIds || hiddenIds.size === 0 || !Array.isArray(team)) return null;
    for (const slot of team) {
        const characterId = getRosterCharacterId(slot);
        if (characterId && hiddenIds.has(characterId)) return findRosterCharacter(characterId) || { characterId };
    }
    return null;
};

// Where staff may field a character hidden from players: admins in quick battles (for testing),
// and any staff in a private game against other staff. Ladder, war and the rest refuse them.
const STAFF_ROLE_NAMES = ['admin', 'global_moderator', 'moderator'];
const canFieldHiddenCharacter = ({ role, mode, opponentRole = null }) => {
    const normalizedRole = String(role || '').trim().toLowerCase();
    if (mode === 'quick') return normalizedRole === 'admin';
    if (mode === 'private') {
        return STAFF_ROLE_NAMES.includes(normalizedRole) &&
            STAFF_ROLE_NAMES.includes(String(opponentRole || '').trim().toLowerCase());
    }
    return false;
};

// userOrRole is the player's account (so supporter early access counts) or, from older callers, a role.
const assertTeamCanBeUsed = async (profile, team = [], userOrRole = 'player') => {
    if (teamHasDuplicateCharacters(team)) {
        throw new Error('Team characters must be unique.');
    }
    const accessUser = userOrRole && typeof userOrRole === 'object' ? userOrRole : { role: userOrRole };
    const normalizedRole = String(accessUser.role || 'player').trim().toLowerCase();
    const supporter = accessUser.supporter || null;
    const policies = await characterRankAccess.getPolicies();
    const lockedCharacterIds = await getMissionLockedCharacterIds();
    const normalizedProfile = normalizeUserProfile({
        profile,
    });
    const invalidCharacter = Array.isArray(team)
        ? team.find((slot) => {
              const rosterCharacterId = getRosterCharacterId(slot);
              if (!rosterCharacterId) {
                  return true;
              }
              return !getCharacterAvailability({
                  policies, user: { role: normalizedRole, supporter }, profile: normalizedProfile,
                  characterId: rosterCharacterId, lockedCharacterIds,
              }).unlocked;
          })
        : null;
    if (invalidCharacter === undefined || invalidCharacter === null) {
        return;
    }
    const rosterCharacterId = getRosterCharacterId(invalidCharacter);
    const rosterCharacterName = getRosterCharacterName(invalidCharacter) || rosterCharacterId || 'Character';
    if (!rosterCharacterId) {
        throw new Error('Invalid team selection.');
    }
    const access = getCharacterAvailability({
        policies, user: { role: normalizedRole, supporter }, profile: normalizedProfile,
        characterId: rosterCharacterId, lockedCharacterIds,
    });
    throw new Error(access.retired
        ? `${rosterCharacterName} is no longer available.`
        : access.hidden
        ? `${rosterCharacterName} is unavailable for your web rank.`
        : `${rosterCharacterName} is locked.`);
};

const buildDefaultUserProfile = (user = {}) => {
    const createdAt = user.createdAt instanceof Date ? user.createdAt : new Date(user.createdAt || Date.now());
    return {
        avatarUrl: DEFAULT_PROFILE_AVATAR,
        backgrounds: {
            selectionUrl: '',
            ingameUrl: '',
        },
        posts: 0,
        ryo: 50,
        inventory: {
            avatars: [],
            titles: [],
            borders: [],
            customTitles: [],
            skins: [],
        },
        equippedTitle: '',
        equippedBorder: '',
        blood: 0,
        equippedSkins: {},
        clan: null,
        clanInvitations: [],
        recentQuickGames: [],
        recentPrivateGames: [],
        recentLadderGames: [],
        missions: createDefaultMissionState(),
        matchmaking: {
            battleBotEnabled: true,
        },
        ladder: {
            level: 1,
            rank: 'Academy Student',
            rankHatUrl: 'hats/academy.png',
            experiencePoints: 0,
            ladderRank: null,
            wins: 0,
            losses: 0,
            streak: 0,
            highestStreak: 0,
            highestLevel: 1,
            famePoints: 0,
            isHokage: false,
        },
        activity: {
            lastOnlineAt: createdAt,
            currentPage: '',
        },
    };
};

const QUICK_GAME_RETENTION_MS = 24 * 60 * 60 * 1000;

const normalizeClanInvitations = (entries = []) =>
    (Array.isArray(entries) ? entries : [])
        .map((entry) => ({
            clanName: typeof entry?.clanName === 'string' ? entry.clanName.trim() : '',
            clanAbbreviation: typeof entry?.clanAbbreviation === 'string' ? entry.clanAbbreviation.trim() : '',
            invitedBy: typeof entry?.invitedBy === 'string' ? entry.invitedBy.trim() : '',
            invitedUsername: typeof entry?.invitedUsername === 'string' ? entry.invitedUsername.trim() : '',
            invitedAt: entry?.invitedAt || null,
        }))
        .filter((entry) => entry.clanName && entry.invitedBy && entry.invitedUsername);

const normalizeCustomRankList = (value, fallbackLabel) => {
    if (Array.isArray(value)) {
        return value
            .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
            .filter(Boolean)
            .slice(0, 25);
    }
    if (typeof value === 'string' && value.trim() && value.trim() !== fallbackLabel) {
        return [value.trim()];
    }
    return [];
};

const normalizeClanRankNames = (value = {}) => ({
    clanLeader: normalizeCustomRankList(value?.clanLeader, DEFAULT_CLAN_RANK_NAMES.clanLeader),
    leader: normalizeCustomRankList(value?.leader, DEFAULT_CLAN_RANK_NAMES.leader),
    captain: normalizeCustomRankList(value?.captain, DEFAULT_CLAN_RANK_NAMES.captain),
    lieutenant: normalizeCustomRankList(value?.lieutenant, DEFAULT_CLAN_RANK_NAMES.lieutenant),
    member: normalizeCustomRankList(value?.member, DEFAULT_CLAN_RANK_NAMES.member),
    trial: normalizeCustomRankList(value?.trial, DEFAULT_CLAN_RANK_NAMES.trial),
});

const CLAN_RANK_KEYS = ['clanLeader', 'leader', 'captain', 'lieutenant', 'member', 'trial'];

const normalizeClanRankKey = (value, fallbackUser = {}, clan = null) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (CLAN_RANK_KEYS.includes(raw)) {
        return raw;
    }

    const rankLabel = typeof clan?.rank === 'string' ? clan.rank.trim().toLowerCase() : '';
    if (rankLabel === 'clan leader') {
        return 'clanLeader';
    }
    if (rankLabel === 'leader') {
        if (
            typeof clan?.createdBy === 'string' &&
            typeof fallbackUser?.username === 'string' &&
            clan.createdBy.trim().toLowerCase() === fallbackUser.username.trim().toLowerCase()
        ) {
            return 'clanLeader';
        }
        return 'leader';
    }
    if (rankLabel === 'captain') {
        return 'captain';
    }
    if (rankLabel === 'lieutenant') {
        return 'lieutenant';
    }
    if (rankLabel === 'member') {
        return 'member';
    }
    if (rankLabel === 'trial') {
        return 'trial';
    }

    if (
        typeof clan?.createdBy === 'string' &&
        typeof fallbackUser?.username === 'string' &&
        clan.createdBy.trim().toLowerCase() === fallbackUser.username.trim().toLowerCase()
    ) {
        return 'clanLeader';
    }

    return 'member';
};

const resolveClanRankLabel = (rankKey, customRankName = '') => {
    const baseLabel = resolveBaseClanRankLabel(rankKey);
    const label = typeof customRankName === 'string' ? customRankName.trim() : '';
    if (!label) {
        return baseLabel;
    }
    return `${label} (Based On ${baseLabel})`;
};

const resolveBaseClanRankLabel = (rankKey) =>
    DEFAULT_CLAN_RANK_NAMES[normalizeClanRankKey(rankKey)] || DEFAULT_CLAN_RANK_NAMES.member;

const clanRankHasPermission = (rankKey, permission) => {
    const normalizedRankKey = normalizeClanRankKey(rankKey);
    const permissionMap = {
        clanLeader: {
            invite: true,
            assignRanks: true,
            manageInfo: true,
            manageAvatar: true,
        },
        leader: {
            invite: true,
            assignRanks: true,
            manageInfo: false,
            manageAvatar: true,
        },
        captain: {
            invite: true,
            assignRanks: true,
            manageInfo: false,
            manageAvatar: false,
        },
        lieutenant: {
            invite: true,
            assignRanks: false,
            manageInfo: false,
            manageAvatar: false,
        },
        member: {
            invite: false,
            assignRanks: false,
            manageInfo: false,
            manageAvatar: false,
        },
        trial: {
            invite: false,
            assignRanks: false,
            manageInfo: false,
            manageAvatar: false,
        },
    };
    return Boolean(permissionMap[normalizedRankKey]?.[permission]);
};

const normalizeRecentQuickGames = (entries = []) => {
    const cutoff = Date.now() - QUICK_GAME_RETENTION_MS;
    return (Array.isArray(entries) ? entries : [])
        .map((entry) => ({
            playedAt: entry?.playedAt || null,
            opponentUsername:
                typeof entry?.opponentUsername === 'string' ? entry.opponentUsername.trim() : '',
            winnerUsername:
                typeof entry?.winnerUsername === 'string' ? entry.winnerUsername.trim() : '',
        }))
        .filter((entry) => entry.playedAt && entry.opponentUsername)
        .map((entry) => {
            const playedDate = new Date(entry.playedAt);
            return Number.isNaN(playedDate.getTime())
                ? null
                : {
                      ...entry,
                      playedAt: playedDate,
                  };
        })
        .filter(Boolean)
        .filter((entry) => entry.playedAt.getTime() >= cutoff)
        .sort((left, right) => right.playedAt.getTime() - left.playedAt.getTime())
        .slice(0, 25);
};

const normalizeRecentLadderGames = (entries = []) => {
    const cutoff = Date.now() - QUICK_GAME_RETENTION_MS;
    return (Array.isArray(entries) ? entries : [])
        .map((entry) => ({
            playedAt: entry?.playedAt || null,
            opponentUsername:
                typeof entry?.opponentUsername === 'string' ? entry.opponentUsername.trim() : '',
            winnerUsername:
                typeof entry?.winnerUsername === 'string' ? entry.winnerUsername.trim() : '',
            expDelta: Number(entry?.expDelta) || 0,
            clanExpDelta: Math.max(0, Number(entry?.clanExpDelta) || 0),
        }))
        .filter((entry) => entry.playedAt && entry.opponentUsername)
        .map((entry) => {
            const playedDate = new Date(entry.playedAt);
            return Number.isNaN(playedDate.getTime())
                ? null
                : {
                      ...entry,
                      playedAt: playedDate,
                  };
        })
        .filter(Boolean)
        .filter((entry) => entry.playedAt.getTime() >= cutoff)
        .sort((left, right) => right.playedAt.getTime() - left.playedAt.getTime())
        .slice(0, 25);
};

const DEFAULT_QUEST_DEFINITIONS = [
    { questId: 'daily_win_3', type: 'daily', title: 'Shinobi Victory', description: 'Win 3 battles in any mode.', target: 3, metric: 'battlesWon', rewards: { ryo: 200 } },
    { questId: 'daily_chakra_50', type: 'daily', title: 'Chakra Control', description: 'Spend 50 total Chakra in battles.', target: 50, metric: 'chakraSpent', rewards: { ryo: 150 } },
    { questId: 'daily_skills_15', type: 'daily', title: 'Jutsu Mastery', description: 'Perform 15 skills in battles.', target: 15, metric: 'skillsUsed', rewards: { ryo: 150 } },
    { questId: 'weekly_ranked_10', type: 'weekly', title: 'Ranked Gladiator', description: 'Win 10 Ranked games.', target: 10, metric: 'rankedWins', rewards: { ryo: 600 } },
    { questId: 'weekly_kills_25', type: 'weekly', title: 'Bounty Hunter', description: 'Defeat 25 enemy shinobi.', target: 25, metric: 'charactersKilled', rewards: { ryo: 500 } },
];

const DEFAULT_ACHIEVEMENT_DEFINITIONS = [
    { id: 'ranked_wins', title: 'Ranked Master', description: 'Win ranked games to prove your shinobi skill.', metric: 'rankedWins', tiers: [
        { tier: 1, target: 5, rewards: { ryo: 250 } },
        { tier: 2, target: 25, rewards: { ryo: 1000 } },
        { tier: 3, target: 100, rewards: { ryo: 3000 } },
    ] },
    { id: 'win_streak', title: 'Unstoppable Shinobi', description: 'Win consecutive ranked games.', metric: 'highestStreak', tiers: [
        { tier: 1, target: 3, rewards: { ryo: 300 } },
        { tier: 2, target: 5, rewards: { ryo: 800 } },
        { tier: 3, target: 10, rewards: { ryo: 2500 } },
    ] },
    { id: 'level_milestones', title: 'Academy Graduate', description: 'Reach higher account level ranks.', metric: 'level', tiers: [
        { tier: 1, target: 5, rewards: { ryo: 500 } },
        { tier: 2, target: 15, rewards: { ryo: 1500 } },
        { tier: 3, target: 30, rewards: { ryo: 5000 } },
    ] },
    { id: 'roster_collector', title: 'Ninja Squad Assembly', description: 'Unlock unique shinobi characters.', metric: 'unlockedCount', tiers: [
        { tier: 1, target: 10, rewards: { ryo: 400 } },
        { tier: 2, target: 25, rewards: { ryo: 1200 } },
        { tier: 3, target: 50, rewards: { ryo: 4000 } },
    ] },
];

const DAILY_LOGIN_CALENDAR_REWARDS = [
    { day: 1, rewards: { ryo: 100 } },
    { day: 2, rewards: { ryo: 150 } },
    { day: 3, rewards: { ryo: 250 } },
    { day: 4, rewards: { ryo: 350 } },
    { day: 5, rewards: { ryo: 500 } },
    { day: 6, rewards: { ryo: 750 } },
    { day: 7, rewards: { ryo: 1500 } },
];
// ── QUEST PERIODS ──
// Each cadence keeps its own progress and claims, tagged with the period they belong to. Dailies
// reset at 00:00 UTC (as the daily spin and check-in do); weeklies at 00:00 UTC on Monday.
// Progress from an earlier period is simply not read, so a quest resets the moment its period ends.
const QUEST_METRICS = ['battlesWon', 'chakraSpent', 'rankedWins', 'skillsUsed', 'charactersKilled', 'hpHealed'];
const QUEST_PERIOD_TYPES = ['daily', 'weekly'];
// Quests count real battles, like missions; the Tower and training are separate.
const QUEST_COUNTED_MODES = new Set(['quick', 'ladder', 'private', 'war']);
const questPeriodType = (type) => (type === 'weekly' ? 'weekly' : 'daily');
const questWeekStart = (now = new Date()) => {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    return day;
};
const questPeriodKey = (type, now = new Date()) => (questPeriodType(type) === 'weekly'
    ? questWeekStart(now).toISOString().slice(0, 10)
    : now.toISOString().slice(0, 10));
const questPeriodResetsAt = (type, now = new Date()) => {
    if (questPeriodType(type) === 'weekly') {
        const next = questWeekStart(now);
        next.setUTCDate(next.getUTCDate() + 7);
        return next.toISOString();
    }
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
};
const emptyQuestProgress = () => Object.fromEntries(QUEST_METRICS.map((metric) => [metric, 0]));
const normalizeQuestPeriod = (period, type, now = new Date()) => {
    const key = questPeriodKey(type, now);
    if (!period || typeof period !== 'object' || period.key !== key) {
        return { key, progress: emptyQuestProgress(), claimedIds: [] };
    }
    const progress = period.progress && typeof period.progress === 'object' ? period.progress : {};
    return {
        key,
        progress: Object.fromEntries(QUEST_METRICS.map((metric) =>
            [metric, Math.max(0, Number(progress[metric]) || 0)])),
        claimedIds: Array.isArray(period.claimedIds) ? period.claimedIds.map(String) : [],
    };
};
function normalizeQuestsState(questsObj = {}, now = new Date()) {
    const source = questsObj && typeof questsObj === 'object' ? questsObj : {};
    return {
        daily: normalizeQuestPeriod(source.daily, 'daily', now),
        weekly: normalizeQuestPeriod(source.weekly, 'weekly', now),
    };
}

function normalizeAchievementsState(achObj = {}) {
    const claimedTiers = achObj.claimedTiers && typeof achObj.claimedTiers === 'object' ? achObj.claimedTiers : {};
    return {
        claimedTiers
    };
}

// Daily spin wheel: one spin per UTC day; the last result is kept so the client can show it again.
function normalizeDailySpinState(spinObj = {}) {
    const source = spinObj && typeof spinObj === 'object' ? spinObj : {};
    return {
        lastSpinDate: typeof source.lastSpinDate === 'string' ? source.lastSpinDate : null,
        totalSpins: Math.max(0, Number(source.totalSpins) || 0),
        lastResult: source.lastResult && typeof source.lastResult === 'object' ? source.lastResult : null,
    };
}

function normalizeLoginRewardsState(loginObj = {}) {
    return {
        streakCount: Math.max(0, Number(loginObj.streakCount) || 0),
        lastClaimDate: typeof loginObj.lastClaimDate === 'string' ? loginObj.lastClaimDate : null,
        totalClaims: Math.max(0, Number(loginObj.totalClaims) || 0),
    };
}

const SKIN_KEY_PATTERN = /^[a-z0-9][a-z0-9_-]{0,127}$/i;
const normalizeEquippedSkins = (value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([characterId, skinId]) =>
        SKIN_KEY_PATTERN.test(characterId) && typeof skinId === 'string' && SKIN_KEY_PATTERN.test(skinId)));
};

const normalizeUserProfile = (user = {}) => {
    const defaults = buildDefaultUserProfile(user);
    const source = user.profile && typeof user.profile === 'object' ? user.profile : {};
    const ladder = source.ladder && typeof source.ladder === 'object' ? source.ladder : {};
    const activity = source.activity && typeof source.activity === 'object' ? source.activity : {};
    const matchmaking =
        source.matchmaking && typeof source.matchmaking === 'object' ? source.matchmaking : {};
    const clan =
        source.clan && typeof source.clan === 'object'
            ? (() => {
                  const customRankNames = normalizeClanRankNames(source.clan.customRankNames);
                  const rankKey = normalizeClanRankKey(source.clan.rankKey, user, source.clan);
                  return {
                      name: typeof source.clan.name === 'string' ? source.clan.name : '',
                      abbreviation:
                          typeof source.clan.abbreviation === 'string' ? source.clan.abbreviation : '',
                      rankKey,
                      customRankName:
                          typeof source.clan.customRankName === 'string' ? source.clan.customRankName.trim() : '',
                      rank:
                          typeof source.clan.customRankName === 'string' && source.clan.customRankName.trim()
                              ? resolveClanRankLabel(rankKey, source.clan.customRankName)
                          : resolveBaseClanRankLabel(rankKey),
                      avatarUrl:
                          typeof source.clan.avatarUrl === 'string' ? source.clan.avatarUrl.trim() : '',
                      joinedAt: source.clan.joinedAt || null,
                      bio: typeof source.clan.bio === 'string' ? source.clan.bio : '',
                      experiencePoints: Math.max(0, Number(source.clan.experiencePoints) || 0),
                      createdBy: typeof source.clan.createdBy === 'string' ? source.clan.createdBy : '',
                      createdAt: source.clan.createdAt || null,
                      customRankNames,
                  };
              })()
            : null;

    const storedExperiencePoints = Number.isFinite(Number(ladder.experiencePoints))
        ? Math.max(0, Number(ladder.experiencePoints))
        : defaults.ladder.experiencePoints;
    const storedLevel = Number.isFinite(Number(ladder.level))
        ? Math.max(1, Number(ladder.level))
        : defaults.ladder.level;
    const inferredExperiencePoints = Math.max(
        storedExperiencePoints,
        getCumulativeExperienceForLevel(storedLevel)
    );
    const normalizedLadderState = deriveLadderStateFromExperience(inferredExperiencePoints);
    const isHokage = Boolean(ladder.isHokage) && normalizedLadderState.level >= 46;
    const rankInfo = getRankInfoForLevel(normalizedLadderState.level, isHokage);

    return {
        avatarUrl:
            typeof source.avatarUrl === 'string' && source.avatarUrl.trim()
                ? source.avatarUrl.trim() === LEGACY_DEFAULT_PROFILE_AVATAR
                    ? defaults.avatarUrl
                    : source.avatarUrl.trim()
                : defaults.avatarUrl,
        backgrounds: {
            selectionUrl:
                typeof source.backgrounds?.selectionUrl === 'string'
                    ? source.backgrounds.selectionUrl.trim()
                    : defaults.backgrounds.selectionUrl,
            ingameUrl:
                typeof source.backgrounds?.ingameUrl === 'string'
                    ? source.backgrounds.ingameUrl.trim()
                    : defaults.backgrounds.ingameUrl,
        },
        posts: Number.isFinite(Number(source.posts)) ? Math.max(0, Number(source.posts)) : defaults.posts,
        ryo: Number.isFinite(Number(source.ryo))
            ? Math.max(0, Math.round(Number(source.ryo)))
            : defaults.ryo,
        clan,
        clanInvitations: normalizeClanInvitations(source.clanInvitations),
        recentQuickGames: normalizeRecentQuickGames(source.recentQuickGames),
        recentPrivateGames: normalizeRecentQuickGames(source.recentPrivateGames),
        recentLadderGames: normalizeRecentLadderGames(source.recentLadderGames),
        recentQuickGamesCount24Hours: normalizeRecentQuickGames(source.recentQuickGames).length,
        recentPrivateGamesCount24Hours: normalizeRecentQuickGames(source.recentPrivateGames).length,
        recentLadderGamesCount24Hours: normalizeRecentLadderGames(source.recentLadderGames).length,
        missions: normalizeMissionState(source.missions),
        // Story and gauntlet are retired for now; saved progress passes through untouched
        // so it is still there when they return.
        ...(source.story && typeof source.story === 'object' ? { story: source.story } : {}),
        ...(source.gauntlet && typeof source.gauntlet === 'object' ? { gauntlet: source.gauntlet } : {}),
        matchmaking: {
            battleBotEnabled:
                typeof matchmaking.battleBotEnabled === 'boolean'
                    ? matchmaking.battleBotEnabled
                    : defaults.matchmaking.battleBotEnabled,
        },
        ladder: {
            level: normalizedLadderState.level,
            rank: rankInfo.rank,
            rankHatUrl: rankInfo.hatUrl,
            experiencePoints: normalizedLadderState.experiencePoints,
            experienceIntoLevel: normalizedLadderState.experienceIntoLevel,
            experienceForNextLevel: normalizedLadderState.experienceForNextLevel,
            experienceToNextLevel: normalizedLadderState.experienceToNextLevel,
            ladderRank: Number.isFinite(Number(ladder.ladderRank))
                ? Math.max(1, Number(ladder.ladderRank))
                : null,
            wins: Number.isFinite(Number(ladder.wins)) ? Math.max(0, Number(ladder.wins)) : defaults.ladder.wins,
            losses: Number.isFinite(Number(ladder.losses))
                ? Math.max(0, Number(ladder.losses))
                : defaults.ladder.losses,
            streak: Number.isFinite(Number(ladder.streak)) ? Number(ladder.streak) : defaults.ladder.streak,
            highestStreak: Number.isFinite(Number(ladder.highestStreak))
                ? Number(ladder.highestStreak)
                : defaults.ladder.highestStreak,
            highestLevel: Math.max(
                normalizedLadderState.level,
                Number.isFinite(Number(ladder.highestLevel))
                    ? Math.max(1, Number(ladder.highestLevel))
                    : defaults.ladder.highestLevel
            ),
            famePoints: Number.isFinite(Number(ladder.famePoints))
                ? Math.max(0, Number(ladder.famePoints))
                : defaults.ladder.famePoints,
            isHokage,
        },
        activity: {
            lastOnlineAt: activity.lastOnlineAt || defaults.activity.lastOnlineAt,
            currentPage: typeof activity.currentPage === 'string' ? activity.currentPage.trim().slice(0, 120) : '',
        },
        quests: normalizeQuestsState(source.quests),
        achievements: normalizeAchievementsState(source.achievements),
        loginRewards: normalizeLoginRewardsState(source.loginRewards),
        dailySpin: normalizeDailySpinState(source.dailySpin),
        redeemedCodes: Array.isArray(source.redeemedCodes) ? source.redeemedCodes.map(String) : [],
        inventory: {
            avatars: Array.isArray(source.inventory?.avatars) ? source.inventory.avatars.map(String) : [],
            titles: Array.isArray(source.inventory?.titles) ? source.inventory.titles.map(String) : [],
            borders: Array.isArray(source.inventory?.borders) ? source.inventory.borders.map(String) : [],
            customTitles: Array.isArray(source.inventory?.customTitles) ? source.inventory.customTitles : [],
            // Black Market skins the player owns (permanent, kept if their support lapses).
            skins: Array.isArray(source.inventory?.skins) ? source.inventory.skins.map(String) : [],
        },
        equippedTitle: typeof source.equippedTitle === 'string' ? source.equippedTitle : '',
        equippedBorder: typeof source.equippedBorder === 'string' ? source.equippedBorder : '',
        // Blood: the Black Market currency, given out by admins. Separate from Ryo.
        blood: Number.isFinite(Number(source.blood)) ? Math.max(0, Math.round(Number(source.blood))) : 0,
        // characterId -> skin id worn when the player fields that character.
        equippedSkins: normalizeEquippedSkins(source.equippedSkins),
    };
};

const isGameBotUsername = (username) =>
    typeof username === 'string' && username.trim().toLowerCase().startsWith(GAME_BOT_USERNAME_PREFIX);

const getPlayerDisplayName = (player) => {
    const displayName =
        typeof player?.displayName === 'string' && player.displayName.trim()
            ? player.displayName.trim()
            : '';
    if (displayName) {
        return displayName;
    }
    const username = typeof player?.username === 'string' ? player.username.trim() : '';
    return isGameBotUsername(username) ? GAME_BOT_DISPLAY_NAME : username;
};

// Records the game in each player's recent quick games and pays their Ryo.
// Returns each player's result for the battle-end screen.
const recordRecentQuickGameForUsers = async ({ match = null, players, winnerUsername, endedAt }) => {
    const usernames = Array.isArray(players)
        ? players
              .map((player) => (typeof player?.username === 'string' ? player.username : ''))
              .filter(Boolean)
        : [];
    if (usernames.length < 2) {
        return null;
    }

    const endedDate = endedAt instanceof Date ? endedAt : new Date(endedAt || Date.now());
    const existingUsers = await usersCollection
        .find(
            { username: { $in: usernames } },
            {
                projection: {
                    _id: 1,
                    username: 1,
                    profile: 1,
                    createdAt: 1,
                },
            }
        )
        .toArray();
    const profilesByUsername = new Map(existingUsers.map((user) => [user.username, normalizeUserProfile(user)]));
    const results = {};

    await Promise.all(
        existingUsers.map(async (user) => {
            const opponentPlayer = (Array.isArray(players) ? players : []).find(
                (player) => player?.username && player.username !== user.username
            );
            const opponentUsername = getPlayerDisplayName(opponentPlayer) || '';
            const winnerPlayer = (Array.isArray(players) ? players : []).find(
                (player) => player?.username && player.username === winnerUsername
            );
            const profile = profilesByUsername.get(user.username) || normalizeUserProfile(user);
            const didWin = Boolean(winnerUsername) && winnerUsername === user.username;
            const opponentLevel =
                Number(profilesByUsername.get(opponentPlayer?.username)?.ladder?.level) ||
                Number(opponentPlayer?.ladderLevel) ||
                Number(profile.ladder?.level) ||
                1;
            const { ryo, parts } = resolveMatchRyo({
                mode: 'quick',
                didWin,
                hasWinner: Boolean(winnerUsername),
                opponentLevel,
                ...readMatchPerformance(match, user.username),
            });
            profile.ryo = Math.max(0, Number(profile.ryo) || 0) + ryo;
            results[user.username] = { didWin, ryoDelta: ryo, ryoParts: parts };
            profile.recentQuickGames = normalizeRecentQuickGames([
                {
                    playedAt: endedDate,
                    opponentUsername,
                    winnerUsername: getPlayerDisplayName(winnerPlayer) || winnerUsername || '',
                },
                ...(Array.isArray(profile.recentQuickGames) ? profile.recentQuickGames : []),
            ]);
            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        profile,
                    },
                }
            );
        })
    );
    return results;
};

const recordRecentPrivateGameForUsers = async ({ players, winnerUsername, endedAt }) => {
    const usernames = Array.isArray(players)
        ? players
              .map((player) => (typeof player?.username === 'string' ? player.username : ''))
              .filter(Boolean)
        : [];
    if (usernames.length < 2) {
        return;
    }

    const endedDate = endedAt instanceof Date ? endedAt : new Date(endedAt || Date.now());
    const existingUsers = await usersCollection
        .find(
            { username: { $in: usernames } },
            {
                projection: {
                    _id: 1,
                    username: 1,
                    profile: 1,
                    createdAt: 1,
                },
            }
        )
        .toArray();

    await Promise.all(
        existingUsers.map(async (user) => {
            const opponentPlayer = (Array.isArray(players) ? players : []).find(
                (player) => player?.username && player.username !== user.username
            );
            const opponentUsername = getPlayerDisplayName(opponentPlayer) || '';
            const winnerPlayer = (Array.isArray(players) ? players : []).find(
                (player) => player?.username && player.username === winnerUsername
            );
            const profile = normalizeUserProfile(user);
            profile.recentPrivateGames = normalizeRecentQuickGames([
                {
                    playedAt: endedDate,
                    opponentUsername,
                    winnerUsername: getPlayerDisplayName(winnerPlayer) || winnerUsername || '',
                },
                ...(Array.isArray(profile.recentPrivateGames) ? profile.recentPrivateGames : []),
            ]);
            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        profile,
                    },
                }
            );
        })
    );
};

const teamHasCharacterId = (match, username, characterId) => {
    if (!match || !username || !characterId) {
        return false;
    }
    const playerEntry = Array.isArray(match.players)
        ? match.players.find((player) => player && player.username === username)
        : null;
    const team = Array.isArray(playerEntry?.team) ? playerEntry.team : [];
    return team.some((rosterIndex) => getRosterCharacterId(rosterIndex) === characterId);
};

const getMissionTeamCharacters = (match, username) => {
    const player = Array.isArray(match?.players)
        ? match.players.find((entry) => entry?.username === username) : null;
    const roster = rosterForMatch(match);
    return (Array.isArray(player?.team) ? player.team : [])
        .map((index) => roster[Number(index)])
        .filter(Boolean);
};

// Groups are worked out from the character as it is in this match's roster, so characters made
// in the ACP Character Editor belong to their groups too.
const countMissionTeamTag = (match, username, tag) =>
    getMissionTeamCharacters(match, username)
        .filter((character) => getMissionCharacterTags(character).has(tag)).length;

const getMissionOpponentUsernames = (match, username) =>
    (Array.isArray(match?.players) ? match.players : [])
        .map((entry) => entry?.username)
        .filter((entry) => entry && entry !== username);

const getMissionTagGoalIncrement = (match, username, goal) => {
    const tag = String(goal?.character_tag || '').trim().toLowerCase();
    if (!tag) return 0;
    const team = getMissionTeamCharacters(match, username);
    const taggedCount = countMissionTeamTag(match, username, tag);
    if (goal.type === 'win_matches_against_tag') {
        return getMissionOpponentUsernames(match, username)
            .some((opponent) => countMissionTeamTag(match, opponent, tag) > 0) ? 1 : 0;
    }
    if (goal.type === 'win_matches_all_team_tag') {
        return team.length === 3 && taggedCount === 3 &&
            teamCoversGroupMembers(tag, team.map((character) => character.characterId)) ? 1 : 0;
    }
    return goal.type === 'win_matches_tag_members' ? taggedCount : Math.min(1, taggedCount);
};

// What the battle engine recorded for one player's characters (battleLogic getUnitMissionStats).
const getMissionUnitStats = (match, username) => {
    const roster = rosterForMatch(match);
    return (Array.isArray(match?.board?.[username]) ? match.board[username] : [])
        .filter(Boolean)
        .map((unit) => ({
            characterId: roster[Number(unit.rosterIndex)]?.characterId || getRosterCharacterId(unit.rosterIndex),
            stats: unit?.state?.missionStats && typeof unit.state.missionStats === 'object'
                ? unit.state.missionStats : null,
        }));
};

// How much one battle moves a counting goal (MISSION_COUNT_GOAL_TYPES and use_skill).
const getMissionCountGoalIncrement = (match, username, goal, didWin) => {
    const units = getMissionUnitStats(match, username);
    const sum = (read) => units.reduce((total, unit) => total + (unit.stats ? read(unit.stats, unit) : 0), 0);
    const goalCharacterIds = Array.isArray(goal.character_ids) ? goal.character_ids : [];
    switch (goal.type) {
        case 'win_matches_against_any':
            return didWin && getMissionOpponentUsernames(match, username).some((opponent) =>
                getMissionTeamCharacters(match, opponent)
                    .some((character) => goalCharacterIds.includes(character.characterId))) ? 1 : 0;
        case 'kill_enemies': {
            const roster = rosterForMatch(match);
            return sum((stats, unit) => {
                if (goalCharacterIds.length && !goalCharacterIds.includes(unit.characterId)) return 0;
                return (Array.isArray(stats.kills) ? stats.kills : []).filter((rosterIndex) => {
                    if (!goal.character_tag) return true;
                    const victim = roster[Number(rosterIndex)];
                    return Boolean(victim) && getMissionCharacterTags(victim).has(goal.character_tag);
                }).length;
            });
        }
        case 'heal_allies': return sum((stats) => Math.max(0, Number(stats.healsReceived) || 0));
        case 'heal_health': return Math.round(sum((stats) => Math.max(0, Number(stats.healthReceived) || 0)));
        case 'use_anti_heal': return sum((stats) => Math.max(0, Number(stats.antiHeals) || 0));
        case 'use_skill_class':
            return sum((stats) => (Array.isArray(stats.uses) ? stats.uses : [])
                .filter((use) => Array.isArray(use?.classes) && use.classes.includes(goal.skill_class)).length);
        case 'use_skill': {
            const skillIds = Array.isArray(goal.skill_ids) ? goal.skill_ids : [goal.skill_id];
            const characterId = normalizeCharacterId(goal.character_id);
            // Battles that started before the engine recorded each use count the old way.
            if (!units.some((unit) => unit.stats && Array.isArray(unit.stats.uses))) {
                return skillIds.reduce((total, skillId) =>
                    total + getSkillUseCountForUser(match, username, skillId, characterId || ''), 0);
            }
            return sum((stats, unit) => {
                if (characterId && unit.characterId !== characterId) return 0;
                return (Array.isArray(stats.uses) ? stats.uses : [])
                    .filter((use) => Array.isArray(use?.ids) && use.ids.some((id) => skillIds.includes(id))).length;
            });
        }
        default: return 0;
    }
};

// Has the player finished a mission (for missions that require it)? A mission that no longer
// exists doesn't hold anything back.
const isRequiredMissionDone = (missionCatalog, progressByMissionId, unlockedIds, missionId) => {
    const required = missionCatalog.find((mission) => mission?.missionId === missionId);
    if (!required) return true;
    if (progressByMissionId?.[missionId]?.completedAt) return true;
    const rewardIds = getMissionRewardCharacterIds(required);
    return rewardIds.length > 0 && rewardIds.every((id) => unlockedIds.has(id));
};

// What a player still needs before a mission counts: the same level and required-mission checks
// applyMissionProgressForUsers makes after each battle. A finished mission is never locked.
const getMissionUnlockState = (missionCatalog, missionState, playerLevel, mission) => {
    const progressByMissionId = missionState?.progressByMissionId || {};
    const unlockedIds = new Set(missionState?.unlockedCharacterIds || []);
    const levelRequired = Math.max(0, Number(mission?.level_requirement) || 0);
    const levelMet = !levelRequired || playerLevel >= levelRequired;
    const requiredMissions = (Array.isArray(mission?.required_mission_ids) ? mission.required_mission_ids : [])
        .map((missionId) => {
            const required = missionCatalog.find((entry) => entry?.missionId === missionId);
            if (!required) return null;
            return {
                missionId,
                title: required.title || missionId,
                done: isRequiredMissionDone(missionCatalog, progressByMissionId, unlockedIds, missionId),
            };
        })
        .filter(Boolean);
    const completed = Boolean(getProgressForMissionRevision(progressByMissionId[mission?.missionId] || {}, mission)
        ?.completedAt);
    return {
        locked: !completed && (!levelMet || requiredMissions.some((entry) => !entry.done)),
        levelRequired,
        levelMet,
        requiredMissions,
    };
};

const getSkillUseCountForUser = (match, username, skillId, characterId = '') => {
    if (!match || !username || !skillId) {
        return 0;
    }
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    return units.reduce((total, unit) => {
        if (!unit) {
            return total;
        }
        if (characterId && getRosterCharacterId(unit.rosterIndex) !== characterId) {
            return total;
        }
        const skillUses = unit?.state?.skillUses;
        const uses =
            skillUses && typeof skillUses === 'object' ? Math.max(0, Number(skillUses[skillId]) || 0) : 0;
        return total + uses;
    }, 0);
};

const awardMissionCompletion = (profile, rewardCharacterId, unlockedIds, alreadyCompleted) => {
    if (!alreadyCompleted) {
        profile.ryo = Math.max(0, (Number(profile.ryo) || 0) + 250);
    }
    if (rewardCharacterId && !unlockedIds.has(rewardCharacterId)) {
        unlockedIds.add(rewardCharacterId);
        return rewardCharacterId;
    }
    return '';
};

const applyMissionProgressForUsers = async (match, winnerUsername, endedAt) => {
    if (!match || !Array.isArray(match.players) || match.players.length < 2) {
        return null;
    }
    if (match.mode !== 'quick' && match.mode !== 'ladder') {
        return null;
    }

    const usernames = match.players
        .map((player) => (typeof player?.username === 'string' ? player.username : ''))
        .filter(Boolean);
    if (!usernames.length) {
        return null;
    }

    const users = await usersCollection
        .find(
            { username: { $in: usernames } },
            {
                projection: {
                    _id: 1,
                    username: 1,
                    profile: 1,
                    createdAt: 1,
                    // Role and supporter tier decide which characters (and so missions) a player can see.
                    role: 1,
                    supporter: 1,
                },
            }
        )
        .toArray();
    if (!users.length) {
        return null;
    }

    const userByUsername = new Map(users.map((user) => [user.username, user]));
    const missionCatalog = await getStoredMissionCatalog();
    const accessPolicies = await characterRankAccess.getPolicies();
    const lockedCharacterIds = await getMissionLockedCharacterIds();
    const missionResultsByUsername = new Map();

    await Promise.all(
        usernames.map(async (username) => {
            const user = userByUsername.get(username);
            if (!user) {
                return;
            }

            const profile = normalizeUserProfile(user);
            const missionState = normalizeMissionState(profile.missions);
            const progressByMissionId = {
                ...(missionState.progressByMissionId || {}),
            };
            const unlockedIds = new Set(missionState.unlockedCharacterIds || []);
            // Required missions are judged as they stood before this battle, so finishing one
            // mission doesn't let the same battle count toward the next.
            const progressBeforeMatch = { ...(missionState.progressByMissionId || {}) };
            const unlockedBeforeMatch = new Set(unlockedIds);
            const teamCharacterIds = getMissionTeamCharacters(match, username)
                .map((character) => character.characterId);
            const userLevel = Number(profile?.ladder?.level) || 1;
            const didWin = Boolean(winnerUsername) && winnerUsername === username;
            // Elite encounters: a win counts double; a loss changes no mission progress at all.
            if (isEliteEncounterMatch(match) && !didWin) {
                return;
            }
            const progressMultiplier = isEliteEncounterMatch(match) ? ELITE_ENCOUNTER_REWARD_MULTIPLIER : 1;
            let mutated = false;
            const completedMissionIds = [];
            const unlockedCharacterIds = [];
            // Only missions this player can see make progress: a mission whose reward character
            // hasn't been released to them (hidden, or early access above their tier) never counts,
            // and neither does one hidden in the Mission Editor. Prerequisites still read the
            // whole catalog.
            const missionsForPlayer = filterMissionsForViewer({
                missions: missionCatalog, user, profile,
                policies: accessPolicies, lockedCharacterIds,
            });

            for (const mission of missionsForPlayer) {
                if (!mission || !mission.missionId) {
                    continue;
                }

                const levelRequirement = Math.max(0, Number(mission.level_requirement) || 0);
                if (levelRequirement > 0 && userLevel < levelRequirement) {
                    continue;
                }

                const allowedModes = Array.isArray(mission.mode_restriction?.allowed_modes)
                    ? mission.mode_restriction.allowed_modes
                    : ['quick', 'ladder'];
                if (!allowedModes.includes(match.mode)) {
                    continue;
                }
                const requiredMissionIds = Array.isArray(mission.required_mission_ids)
                    ? mission.required_mission_ids : [];
                if (!requiredMissionIds.every((requiredId) =>
                    isRequiredMissionDone(missionCatalog, progressBeforeMatch, unlockedBeforeMatch, requiredId))) {
                    continue;
                }
                const excludedCharacterIds = Array.isArray(mission.excluded_character_ids)
                    ? mission.excluded_character_ids : [];
                if (excludedCharacterIds.some((id) => teamCharacterIds.includes(id))) {
                    continue;
                }

                const rewardCharacterIds = getMissionRewardCharacterIds(mission);
                const missionGoals = normalizeMissionGoalList(mission.goals || []);
                const trackedGoals = missionGoals;
                const existingProgress = getProgressForMissionRevision(
                    progressByMissionId[mission.missionId] || {}, mission
                );
                const alreadyCompleted = Boolean(existingProgress.completedAt);
                const existingGoalProgressByIndex = {
                    ...(existingProgress.goalProgressByIndex || existingProgress.goalProgress || {}),
                };
                if (rewardCharacterIds.length && rewardCharacterIds.every((id) => unlockedIds.has(id))) {
                    if (!alreadyCompleted) {
                        progressByMissionId[mission.missionId] = normalizeMissionProgressEntry({
                            ...existingProgress,
                            completedAt: endedAt || existingProgress.completedAt || new Date(),
                        });
                        mutated = true;
                    }
                    continue;
                }
                const nextGoalProgressByIndex = { ...existingGoalProgressByIndex };
                let hasTrackableGoals = false;
                let allTrackableGoalsComplete = trackedGoals.length > 0;

                trackedGoals.forEach((goal, goalIndex) => {
                    if (!goal || !goal.type) {
                        return;
                    }
                    const goalType = String(goal.type).trim().toLowerCase();
                    if (
                        goalType !== 'win_matches' &&
                        goalType !== 'win_streak' &&
                        goalType !== 'reach_rank' &&
                        goalType !== 'win_matches_same_team' &&
                        goalType !== 'win_streak_any' &&
                        goalType !== 'win_matches_any' &&
                        goalType !== 'win_matches_tag' &&
                        goalType !== 'win_matches_against_tag' &&
                        goalType !== 'win_matches_all_team_tag' &&
                        goalType !== 'win_matches_tag_members' &&
                        goalType !== 'use_skill' &&
                        !MISSION_COUNT_GOAL_TYPES.includes(goalType)
                    ) {
                        return;
                    }
                    hasTrackableGoals = true;
                    const targetCount =
                        goalType === 'reach_rank'
                            ? Math.max(0, Number(goal.rank) || 0)
                            : Math.max(0, Number(goal.wins) || 0);
                    if (!targetCount) {
                        allTrackableGoalsComplete = false;
                        return;
                    }
                    const goalCharacterId = normalizeCharacterId(goal.character_id);
                    const hasGoalCharacter = goalCharacterId
                        ? teamHasCharacterId(match, username, goalCharacterId)
                        : true;
                    const sameTeamCharacterIds = Array.isArray(goal.character_ids)
                        ? goal.character_ids.map((value) => normalizeCharacterId(value)).filter(Boolean)
                        : [];
                    const hasSameTeamCharacters =
                        sameTeamCharacterIds.length >= 2 &&
                        sameTeamCharacterIds.every((characterId) =>
                            teamHasCharacterId(match, username, characterId)
                        );
                    const anyStreakCharacterIds = Array.isArray(goal.character_ids)
                        ? goal.character_ids.map((value) => normalizeCharacterId(value)).filter(Boolean)
                        : [];
                    const hasAnyStreakCharacter =
                        anyStreakCharacterIds.length > 0 &&
                        anyStreakCharacterIds.some((characterId) => teamHasCharacterId(match, username, characterId));
                    const existingGoalProgress = normalizeMissionGoalProgressEntry(
                        nextGoalProgressByIndex[goalIndex] || {}
                    );
                    const nextGoalProgress = {
                        ...existingGoalProgress,
                    };

                    if (existingGoalProgress.completedAt) {
                        // A finished goal stays finished: a later loss must not undo a streak already
                        // achieved. Restoring the full count also repairs goals reset before this rule.
                        nextGoalProgress.count = Math.max(targetCount, Number(existingGoalProgress.count) || 0);
                    } else if (goalType === 'win_matches') {
                        if (didWin && hasGoalCharacter) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + progressMultiplier
                            );
                        }
                    } else if (goalType === 'win_streak') {
                        if (didWin && hasGoalCharacter) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + progressMultiplier
                            );
                        } else if (winnerUsername) {
                            nextGoalProgress.count = 0;
                        }
                    } else if (goalType === 'reach_rank') {
                        nextGoalProgress.count = Math.min(targetCount, Math.max(0, userLevel));
                    } else if (goalType === 'win_matches_same_team') {
                        if (didWin && hasSameTeamCharacters) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + progressMultiplier
                            );
                        }
                    } else if (goalType === 'win_streak_any') {
                        if (didWin && hasAnyStreakCharacter) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + progressMultiplier
                            );
                        } else if (winnerUsername) {
                            nextGoalProgress.count = 0;
                        }
                    } else if (goalType === 'win_matches_any') {
                        if (didWin && hasAnyStreakCharacter) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + progressMultiplier
                            );
                        }
                    } else if (goalType === 'win_matches_tag' ||
                        goalType === 'win_matches_against_tag' ||
                        goalType === 'win_matches_all_team_tag' ||
                        goalType === 'win_matches_tag_members') {
                        const increment = getMissionTagGoalIncrement(match, username, goal);
                        if (didWin && increment > 0) {
                            nextGoalProgress.count = Math.min(targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + increment * progressMultiplier);
                        }
                    } else if (goalType === 'use_skill' || MISSION_COUNT_GOAL_TYPES.includes(goalType)) {
                        const countThisMatch = getMissionCountGoalIncrement(match, username, goal, didWin);
                        if (countThisMatch > 0) {
                            nextGoalProgress.count = Math.min(
                                targetCount,
                                Math.max(0, Number(existingGoalProgress.count) || 0) + countThisMatch * progressMultiplier
                            );
                        }
                    }

                    if (nextGoalProgress.count >= targetCount) {
                        nextGoalProgress.completedAt =
                            existingGoalProgress.completedAt || endedAt || new Date();
                    }
                    nextGoalProgress.updatedAt = endedAt || new Date();
                    nextGoalProgressByIndex[goalIndex] = normalizeMissionGoalProgressEntry(
                        nextGoalProgress
                    );

                    if (!nextGoalProgressByIndex[goalIndex].completedAt) {
                        allTrackableGoalsComplete = false;
                    }
                });

                const nextProgress = normalizeMissionProgressEntry({
                    ...existingProgress,
                    revision: mission.revision,
                    goalProgressByIndex: nextGoalProgressByIndex,
                    goalProgress: nextGoalProgressByIndex,
                });

                if (hasTrackableGoals && allTrackableGoalsComplete) {
                    nextProgress.completedAt = existingProgress.completedAt || endedAt || new Date();
                    nextProgress.unlockedAt = nextProgress.completedAt;
                    if (!alreadyCompleted) {
                        completedMissionIds.push(mission.missionId);
                    }
                    rewardCharacterIds.forEach((id, rewardIndex) => {
                        const newlyUnlockedCharacterId = awardMissionCompletion(
                            profile, id, unlockedIds, alreadyCompleted || rewardIndex > 0
                        );
                        if (newlyUnlockedCharacterId) {
                            unlockedCharacterIds.push(newlyUnlockedCharacterId);
                            mutated = true;
                        }
                    });
                }

                const progressChanged =
                    JSON.stringify(nextProgress) !== JSON.stringify(existingProgress);
                if (progressChanged) {
                    progressByMissionId[mission.missionId] = nextProgress;
                    mutated = true;
                } else if (
                    rewardCharacterIds.length > 0 &&
                    hasTrackableGoals &&
                    allTrackableGoalsComplete &&
                    rewardCharacterIds.some((id) => !unlockedIds.has(id))
                ) {
                    rewardCharacterIds.forEach((id) => {
                        if (!unlockedIds.has(id)) {
                            unlockedIds.add(id);
                            unlockedCharacterIds.push(id);
                        }
                    });
                    mutated = true;
                }
            }

            if (!mutated) {
                return;
            }

            profile.missions = {
                ...profile.missions,
                progressByMissionId,
                progress: progressByMissionId,
                unlockedCharacterIds: Array.from(unlockedIds),
            };

            const normalizedProfile = normalizeUserProfile({
                ...user,
                profile,
            });
            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        profile: normalizedProfile,
                    },
                }
            );
            missionResultsByUsername.set(username, {
                completedMissionIds: Array.from(new Set(completedMissionIds)),
                unlockedCharacterIds: Array.from(new Set(unlockedCharacterIds)),
                unlockedCharacters: Array.from(new Set(unlockedCharacterIds)).map((characterId) => ({
                    characterId,
                    name: getCharacterDisplayNameById(characterId),
                })),
            });
        })
    );

    return Object.fromEntries(missionResultsByUsername);
};

const addClanExperience = async (clanName, clanExpDelta) => {
    const normalizedClanName = typeof clanName === 'string' ? clanName.trim().toLowerCase() : '';
    const gain = Math.max(0, Number(clanExpDelta) || 0);
    if (!normalizedClanName || gain <= 0) {
        return 0;
    }

    const users = await usersCollection
        .find(
            {},
            {
                projection: {
                    _id: 1,
                    profile: 1,
                    createdAt: 1,
                },
            }
        )
        .toArray();

    const matchingUsers = users.filter((entry) => {
        const profile = normalizeUserProfile(entry);
        const clan = profile.clan;
        return (
            clan &&
            String(clan.name || '').trim().toLowerCase() === normalizedClanName
        );
    });

    if (!matchingUsers.length) {
        return 0;
    }

    await Promise.all(
        matchingUsers.map(async (entry) => {
            const profile = normalizeUserProfile(entry);
            if (!profile.clan) {
                return;
            }
            profile.clan.experiencePoints = Math.max(0, Number(profile.clan.experiencePoints) || 0) + gain;
            await usersCollection.updateOne(
                { _id: entry._id },
                {
                    $set: {
                        profile,
                    },
                }
            );
        })
    );

    return gain;
};

const recalculatePlayerLadderStandings = async () => {
    const users = await usersCollection
        .find(
            {},
            {
                projection: {
                    _id: 1,
                    username: 1,
                    createdAt: 1,
                    profile: 1,
                },
            }
        )
        .toArray();

    if (!users.length) {
        return new Map();
    }

    const normalizedUsers = users.map((user) => ({
        user,
        profile: normalizeUserProfile(user),
    }));

    normalizedUsers.sort((left, right) => {
        const leftLadder = left.profile.ladder || {};
        const rightLadder = right.profile.ladder || {};
        if ((rightLadder.level || 0) !== (leftLadder.level || 0)) {
            return (rightLadder.level || 0) - (leftLadder.level || 0);
        }
        if ((rightLadder.experiencePoints || 0) !== (leftLadder.experiencePoints || 0)) {
            return (rightLadder.experiencePoints || 0) - (leftLadder.experiencePoints || 0);
        }
        if ((rightLadder.wins || 0) !== (leftLadder.wins || 0)) {
            return (rightLadder.wins || 0) - (leftLadder.wins || 0);
        }
        return String(left.user.username || '').localeCompare(String(right.user.username || ''));
    });

    const hokageIndex = normalizedUsers.findIndex(
        (entry) => (Number(entry.profile?.ladder?.level) || 0) >= 46
    );
    const updates = [];
    const profileByUsername = new Map();

    normalizedUsers.forEach((entry, index) => {
        const normalizedProfile = normalizeUserProfile(entry.user);
        const shouldBeHokage = hokageIndex >= 0 && index === hokageIndex;
        normalizedProfile.ladder.ladderRank = index + 1;
        normalizedProfile.ladder.isHokage = shouldBeHokage;
        const finalProfile = normalizeUserProfile({
            ...entry.user,
            profile: normalizedProfile,
        });
        profileByUsername.set(entry.user.username, finalProfile);
        const profileChanged =
            JSON.stringify(entry.user.profile || null) !== JSON.stringify(finalProfile);
        if (profileChanged) {
            updates.push(
                usersCollection.updateOne(
                    { _id: entry.user._id },
                    {
                        $set: {
                            profile: finalProfile,
                        },
                    }
                )
            );
        }
    });

    if (updates.length > 0) {
        await Promise.all(updates);
    }

    return profileByUsername;
};

// ── QUEST PROGRESS ──
// Adds counts to the player's current daily and weekly periods. A period the player hasn't
// counted in yet (a new day or week) starts fresh with these counts.
const recordQuestProgress = async (username, increments = {}, now = new Date()) => {
    if (!usersCollection || typeof username !== 'string' || !username) return;
    const counts = {};
    QUEST_METRICS.forEach((metric) => {
        const amount = Math.max(0, Math.floor(Number(increments[metric]) || 0));
        if (amount > 0) counts[metric] = amount;
    });
    if (!Object.keys(counts).length) return;
    for (const type of QUEST_PERIOD_TYPES) {
        const key = questPeriodKey(type, now);
        const keyPath = `profile.quests.${type}.key`;
        const $inc = {};
        Object.entries(counts).forEach(([metric, amount]) => { $inc[`profile.quests.${type}.progress.${metric}`] = amount; });
        const added = await usersCollection.updateOne({ username, [keyPath]: key }, { $inc });
        if (added.matchedCount) continue;
        const started = await usersCollection.updateOne(
            { username, [keyPath]: { $ne: key } },
            { $set: { [`profile.quests.${type}`]: { key, progress: { ...emptyQuestProgress(), ...counts }, claimedIds: [] } } }
        );
        // Another write started this period first: add to it instead.
        if (!started.matchedCount) await usersCollection.updateOne({ username, [keyPath]: key }, { $inc });
    }
};

const isQuestCountedPlayer = (match, username) => {
    if (!match || !QUEST_COUNTED_MODES.has(match.mode)) return false;
    const player = (match.players || []).find((entry) => entry?.username === username);
    return Boolean(player) && !player.isBot;
};

// The skills a player sends at the end of their turn, and the chakra they pay for them.
const tallyQueuedQuestProgress = (pending) => {
    const queued = pending && pending.queuedByActorSlot && typeof pending.queuedByActorSlot === 'object'
        ? Object.values(pending.queuedByActorSlot).filter(Boolean) : [];
    return {
        skillsUsed: queued.length,
        chakraSpent: queued.reduce((sum, entry) => sum
            + Object.values(entry.reservedSpecific || {}).reduce((total, amount) => total + (Number(amount) || 0), 0)
            + (Number(entry.requiredRandom) || 0), 0),
    };
};

// At the end of a match: wins, ranked wins, and the enemy characters that fell.
const recordQuestMatchResults = async (match, winnerUsername) => {
    const players = Array.isArray(match?.players) ? match.players : [];
    await Promise.all(players.map(async (player) => {
        const username = player?.username;
        if (!isQuestCountedPlayer(match, username)) return;
        const won = Boolean(winnerUsername) && winnerUsername === username;
        const defeated = players
            .filter((other) => other?.username && other.username !== username)
            .reduce((sum, other) => sum + (Array.isArray(match.board?.[other.username]) ? match.board[other.username] : [])
                .filter((unit) => unit && (unit.alive === false || (Number(unit.hp) || 0) <= 0)).length, 0);
        await recordQuestProgress(username, {
            battlesWon: won ? 1 : 0,
            rankedWins: won && match.mode === 'ladder' ? 1 : 0,
            charactersKilled: defeated,
        });
    }));
};

// Refer-a-Friend: each finished ladder or quick battle counts toward a referred player's payout.
// A failure here must never stop the match from ending.
const recordReferralBattles = async (match) => {
    if (!['ladder', 'quick'].includes(match?.mode)) return;
    await Promise.all((Array.isArray(match.players) ? match.players : []).map(async (player) => {
        if (!player?.username || player.isBot || isGameBotUsername(player.username)) return;
        try {
            await referralService.recordBattle({
                mode: match.mode,
                username: player.username,
                turns: readMatchPerformance(match, player.username).turns,
            });
        } catch (error) {
            console.error('Referral battle count error:', error);
        }
    }));
};

// Character Mastery XP for a finished match: paid once per player per match, whatever the mode
// (which modes pay is an ACP setting). A failure here must never stop the match from ending.
const applyMatchMasteryRewards = async (match, winnerUsername) => {
    try {
        return await masteryService.awardMatch({
            match,
            winnerUsername: winnerUsername || null,
            roster: rosterForMatch(match),
            resolveUserIds: async (usernames) => {
                const users = await usersCollection
                    .find({ username: { $in: usernames } }, { projection: { _id: 1, username: 1 } })
                    .toArray();
                return Object.fromEntries(users.map((user) => [user.username, String(user._id)]));
            },
        });
    } catch (error) {
        console.error('Character mastery award error:', error);
        return null;
    }
};

// A player's mastery for the team-select screen: every character they have XP with, plus how an
// unplayed character reads. Null when mastery is switched off or the account can't be found.
const findMasteryUserId = async (username) => {
    if (!usersCollection || !username) return '';
    const user = await usersCollection.findOne({ username }, { projection: { _id: 1 } });
    return user?._id ? String(user._id) : '';
};
const loadRosterMasteryForUser = async (username) => {
    if (!masteryService.ready()) return null;
    const userId = await findMasteryUserId(username);
    if (!userId) return null;
    const { config, characters } = await masteryService.getUserMastery(userId);
    if (!config.enabled) return null;
    return {
        levels: config.levels.map((level, index) => ({ ...level, numeral: MASTERY_NUMERALS[index] })),
        unmastered: describeMastery(0, config.levels),
        byCharacterId: Object.fromEntries(characters.map((entry) => [entry.characterId, entry])),
    };
};

const applyMatchCompletionRewards = async (match, winnerUsername, endedAt) => {
    if (!match || !Array.isArray(match.players) || match.players.length < 2) {
        return null;
    }

    match.masteryResults = await applyMatchMasteryRewards(match, winnerUsername);

    if (match.mode === 'training') {
        return null;
    }

    // Tower battles only advance the Tower run: no EXP, ladder record, missions or recent games.
    if (match.mode === 'tower') {
        try {
            await towerRouter?.recordTowerBattleResult(match, winnerUsername);
        } catch (error) {
            // The run reconciles from the ended match the next time it is read.
            console.error('Tower battle result error:', error);
        }
        return null;
    }

    // Quest progress must never stop a match from ending.
    try {
        await recordQuestMatchResults(match, winnerUsername);
    } catch (error) {
        console.error('Quest match progress error:', error);
    }

    const missionResults = await applyMissionProgressForUsers(match, winnerUsername, endedAt);
    match.missionResults =
        missionResults && Object.keys(missionResults).length > 0 ? missionResults : null;

    if (match.mode === 'war') {
        // A scoring failure must not stop the match itself from ending.
        try {
            await clanWarsRouter?.recordWarBattleResult(match, winnerUsername, endedAt);
        } catch (error) {
            console.error('Clan war battle result error:', error);
        }
        return null;
    }

    if (match.mode === 'private') {
        await recordRecentPrivateGameForUsers({
            players: match.players || [],
            winnerUsername: winnerUsername || '',
            endedAt,
        });
        return null;
    }

    if (match.mode !== 'ladder') {
        const quickResults = await recordRecentQuickGameForUsers({
            match,
            players: match.players || [],
            winnerUsername: winnerUsername || '',
            endedAt,
        });
        await recordReferralBattles(match);
        if (!quickResults) return null;
        Object.keys(quickResults).forEach((username) => {
            quickResults[username].missionResult = missionResults?.[username] || null;
        });
        return quickResults;
    }

    const usernames = match.players
        .map((player) => (typeof player?.username === 'string' ? player.username : ''))
        .filter(Boolean);
    if (usernames.length < 2) {
        return null;
    }

    const users = await usersCollection
        .find(
            { username: { $in: usernames } },
            {
                projection: {
                    _id: 1,
                    username: 1,
                    createdAt: 1,
                    profile: 1,
                },
            }
        )
        .toArray();
    if (users.length < 1) {
        return null;
    }

    const userByUsername = new Map(users.map((user) => [user.username, user]));
    const initialProfiles = new Map(
        users.map((user) => [user.username, normalizeUserProfile(user)])
    );
    const preliminaryResults = new Map();

    for (const username of usernames) {
        const user = userByUsername.get(username);
        const profile = initialProfiles.get(username);
        const opponentEntry = (Array.isArray(match.players) ? match.players : []).find(
            (entry) => entry?.username && entry.username !== username
        );
        const opponentUsername =
            typeof opponentEntry?.username === 'string' ? opponentEntry.username : '';
        const opponentProfile = initialProfiles.get(opponentUsername) || {
            ...buildDefaultUserProfile(),
            ladder: {
                ...buildDefaultUserProfile().ladder,
                level: Math.max(
                    1,
                    Number(opponentEntry?.ladderLevel) || Number(profile?.ladder?.level) || 1
                ),
            },
        };
        if (!user || !profile) {
            continue;
        }

        const didWin = Boolean(winnerUsername) && winnerUsername === username;
        const { expChange, ryoDelta, ryoParts, recordsResult } = resolveLadderRewardsForResult({
            elite: isEliteEncounterMatch(match),
            eliteBounty: Number(match.eliteEncounter?.bounty) || 0,
            didWin,
            hasWinner: Boolean(winnerUsername),
            playerLevel: profile.ladder.level,
            opponentLevel: opponentProfile.ladder.level,
            ...readMatchPerformance(match, username),
        });
        const previousExperiencePoints = profile.ladder.experiencePoints;
        const nextExperiencePoints = Math.min(
            LADDER_MAX_EXPERIENCE_POINTS,
            Math.max(0, previousExperiencePoints + expChange)
        );
        profile.ladder.experiencePoints = nextExperiencePoints;
        profile.ryo = Math.max(0, Number(profile.ryo) || 0) + ryoDelta;
        if (!recordsResult) {
            // An elite loss leaves the record, streak, EXP and clan EXP untouched.
        } else if (didWin) {
            profile.ladder.wins += 1;
            profile.ladder.streak = Math.max(0, Number(profile.ladder.streak) || 0) + 1;
            profile.ladder.highestStreak = Math.max(
                Number(profile.ladder.highestStreak) || 0,
                profile.ladder.streak
            );
        } else if (winnerUsername) {
            profile.ladder.losses += 1;
            profile.ladder.streak = 0;
        }

        const expDelta = nextExperiencePoints - previousExperiencePoints;
        const clanRankKey = normalizeClanRankKey(profile.clan?.rankKey || '', user, profile.clan);
        const clanExpDelta =
            expDelta > 0 && profile.clan?.name && clanRankKey !== 'trial'
                ? Math.floor(expDelta / 2)
                : 0;

        profile.recentLadderGames = normalizeRecentLadderGames([
            {
                playedAt: endedAt,
                opponentUsername: getPlayerDisplayName(opponentEntry) || opponentUsername,
                winnerUsername:
                    getPlayerDisplayName(
                        (Array.isArray(match.players) ? match.players : []).find(
                            (entry) => entry?.username && entry.username === winnerUsername
                        )
                    ) ||
                    winnerUsername ||
                    '',
                expDelta,
                clanExpDelta,
            },
            ...(Array.isArray(profile.recentLadderGames) ? profile.recentLadderGames : []),
        ]);

        const normalizedProfile = normalizeUserProfile({
            ...user,
            profile,
        });
        await usersCollection.updateOne(
            { _id: user._id },
            {
                $set: {
                    profile: normalizedProfile,
                },
            }
        );

        if (clanExpDelta > 0) {
            await addClanExperience(profile.clan?.name || '', clanExpDelta);
        }

        preliminaryResults.set(username, {
            didWin,
            elite: isEliteEncounterMatch(match),
            expDelta,
            clanExpDelta,
            ryoDelta,
            ryoParts,
            missionResult: missionResults?.[username] || null,
            previousExperiencePoints,
            previousLevel: initialProfiles.get(username)?.ladder?.level || 1,
            previousRank: initialProfiles.get(username)?.ladder?.rank || 'Academy Student',
        });
    }

    const refreshedProfiles = await recalculatePlayerLadderStandings();
    const results = {};
    usernames.forEach((username) => {
        const prelim = preliminaryResults.get(username);
        const finalProfile = refreshedProfiles.get(username);
        if (!prelim || !finalProfile) {
            return;
        }
        results[username] = {
            didWin: prelim.didWin,
            elite: Boolean(prelim.elite),
            expDelta: prelim.expDelta,
            clanExpDelta: prelim.clanExpDelta || 0,
            ryoDelta: prelim.ryoDelta || 0,
            ryoParts: prelim.ryoParts || [],
            missionResult: prelim.missionResult || null,
            previousExperiencePoints: prelim.previousExperiencePoints,
            currentExperiencePoints: finalProfile.ladder.experiencePoints,
            previousLevel: prelim.previousLevel,
            currentLevel: finalProfile.ladder.level,
            previousRank: prelim.previousRank,
            currentRank: finalProfile.ladder.rank,
            ladderRank: finalProfile.ladder.ladderRank || null,
            rankHatUrl: finalProfile.ladder.rankHatUrl || '',
        };
    });

    await recordReferralBattles(match);
    return results;
};

const serializeUserForClient = (user = {}) => ({
    username: user.username,
    email: user.email,
    role: user.role || 'player',
    supporter: serializeSupporter(user),
    createdAt: user.createdAt,
    savedTeamIndices: Array.isArray(user.savedTeamIndices) ? user.savedTeamIndices : [],
    profile: normalizeUserProfile(user),
});

const serializePublicUserProfile = (user = {}) => ({
    username: user.username,
    role: user.role || 'player',
    createdAt: user.createdAt,
    profile: normalizeUserProfile(user),
});

const serializeAdminUserDocument = (user = {}) => ({
    username: user.username,
    usernameLower: user.usernameLower,
    email: user.email,
    passwordHash: user.passwordHash,
    role: user.role || 'player',
    supporter: serializeSupporter(user),
    createdAt: user.createdAt,
    savedTeamIndices: Array.isArray(user.savedTeamIndices) ? user.savedTeamIndices : [],
    profile: normalizeUserProfile(user),
});

const normalizeNewsParagraphs = (value) => {
    if (typeof value === 'string') {
        return value
            .split(/\r?\n\r?\n+/)
            .map((p) => p.trim())
            .filter(Boolean)
            .slice(0, 100);
    }
    return (Array.isArray(value) ? value : [])
        .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
        .filter(Boolean)
        .slice(0, 100);
};

const buildCharacterCatalog = () =>
    charactersData.map((character = {}) => ({
        characterId: typeof character.characterId === 'string' ? character.characterId : '',
        name: typeof character.name === 'string' ? character.name : '',
        facePicture: typeof character.facePicture === 'string' ? character.facePicture : '',
        requiredMissionId: typeof character.requiredMissionId === 'string' ? character.requiredMissionId.trim() : '',
        // The roster description (the field name's typo is canonical). News posts quote it when a character is released.
        description: typeof character.characterdeescription === 'string' ? character.characterdeescription : '',
        // The passive can be balanced like any skill, so patch notes need it too. It has no id of its own.
        passive: character.passive && typeof character.passive.name === 'string' && character.passive.name.trim()
            ? { id: 'passive', name: character.passive.name, skillimage: typeof character.passive.icon === 'string' ? character.passive.icon : '' }
            : null,
        skills: (Array.isArray(character.skills) ? character.skills : []).map((skill = {}) => ({
            id: typeof skill.id === 'string' ? skill.id : '',
            name: typeof skill.name === 'string' ? skill.name : '',
            skillimage: typeof skill.skillimage === 'string' ? skill.skillimage : '',
        })),
    }));

const getMissionRankKey = (mission = {}) => {
    if (['dc', 'b', 'a', 's'].includes(mission?.mission_rank)) return mission.mission_rank;
    const level = Math.max(0, Number(mission?.level_requirement) || 0) || 1;
    if (level >= 40) return 's';
    if (level >= 30) return 'a';
    if (level >= 20) return 'b';
    return 'dc';
};

const getCharacterPriceForMissionRank = (rankKey = 'dc') => {
    const prices = {
        dc: 5000,
        b: 10000,
        a: 25000,
        s: 50000,
    };
    return prices[rankKey] || prices.dc;
};

const getCharacterPriceForMissionId = (missionId = '', missionCatalog = []) => {
    const normalizedMissionId = slugifyMissionId(missionId);
    const mission = (Array.isArray(missionCatalog) ? missionCatalog : []).find(
        (entry) => slugifyMissionId(entry?.missionId) === normalizedMissionId
    );
    return getCharacterPriceForMissionRank(getMissionRankKey(mission));
};

let characterCatalog = buildCharacterCatalog();

const serializeCharactersDataFile = (nextCharacters) =>
    'const characters = ' +
    JSON.stringify(nextCharacters, null, 4) +
    ';\n\nif (typeof module !== \'undefined\') {\n    module.exports = characters;\n}\n';

// Saves the live roster from the ACP. The stored roster is the playable roster: its order is
// the roster index order that matches, saved teams and stats use, so characters are only ever
// added at the end, and retired rather than removed. Matches already running keep the version
// they started with. Every changed character is recorded in its version history.
const saveCharacters = async (nextCharacters, { savedBy = '', action = 'edit' } = {}) => {
    if (!appStateCollection) {
        throw new Error('Database not connected.');
    }
    const outgoingCharacters = charactersData;
    const nextVersion = await rosterVersions.prepareNextVersion(outgoingCharacters);
    const now = new Date();
    await appStateCollection.updateOne(
        { key: CHARACTERS_STATE_KEY },
        {
            $set: {
                key: CHARACTERS_STATE_KEY,
                characters: nextCharacters,
                rosterVersion: nextVersion,
                updatedAt: now,
            },
        },
        { upsert: true }
    );
    await appStateCollection.updateOne(
        { key: CHARACTER_MIGRATIONS_STATE_KEY },
        {
            $set: {
                key: CHARACTER_MIGRATIONS_STATE_KEY,
                ...completedMigrationFields(CHARACTER_MIGRATIONS, now),
                updatedAt: now,
            },
        },
        { upsert: true }
    );
    // Switch new matches to the new roster in one step, so none starts on a mix of the two.
    rosterVersions.activate(nextVersion, outgoingCharacters);
    charactersData = nextCharacters;
    characterCatalog = buildCharacterCatalog();
    await characterHistory.record(diffRosters(outgoingCharacters, nextCharacters), {
        savedBy, action, rosterVersion: nextVersion,
    });
    rosterVersions.prune();
    try {
        fs.writeFileSync(path.join(__dirname, 'characters.js'), serializeCharactersDataFile(nextCharacters), 'utf-8');
    } catch (diskErr) {
        console.warn('Could not write updated characters.js to disk:', diskErr);
    }
};

// Runs roster changes one at a time, so two admins saving at once can't overwrite each other.
// buildNext receives the current roster and returns the next one (or throws to cancel).
let characterSaveQueue = Promise.resolve();
const updateCharacters = (buildNext, options) => {
    const run = characterSaveQueue.then(async () => {
        const next = await buildNext(charactersData);
        await saveCharacters(next, options);
        return next;
    });
    characterSaveQueue = run.catch(() => {});
    return run;
};

// Admin edits made through the Character Editor (including images) are stored in
// Mongo so they survive redeploys/restarts on hosts with an ephemeral filesystem.
// characters.js remains the version-controlled seed and the source for new
// characters shipped in code; it is merged in below without resurrecting anything
// the admin has deliberately deleted by characterId.
const getStoredCharacters = async () => {
    const defaultCharacters = selectActiveRoster(charactersData);
    if (!appStateCollection) {
        return defaultCharacters;
    }

    const storedState = await appStateCollection.findOne({ key: CHARACTERS_STATE_KEY });
    if (!storedState || !Array.isArray(storedState.characters)) {
        const now = new Date();
        await appStateCollection.updateOne(
            { key: CHARACTERS_STATE_KEY },
            { $set: { key: CHARACTERS_STATE_KEY, characters: defaultCharacters, updatedAt: now } },
            { upsert: true }
        );
        await appStateCollection.updateOne(
            { key: CHARACTER_MIGRATIONS_STATE_KEY },
            {
                $set: {
                    key: CHARACTER_MIGRATIONS_STATE_KEY,
                    ...completedMigrationFields(CHARACTER_MIGRATIONS, now),
                    updatedAt: now,
                },
            },
            { upsert: true }
        );
        return defaultCharacters;
    }

    const migrationState =
        (await appStateCollection.findOne({ key: CHARACTER_MIGRATIONS_STATE_KEY })) || {};
    const completedMigrations =
        migrationState.completed && typeof migrationState.completed === 'object'
            ? migrationState.completed
            : {};
    const pendingMigrations = CHARACTER_MIGRATIONS.filter((migration) => !completedMigrations[migration.id]);
    const defaultByCharacterId = new Map(
        defaultCharacters
            .filter((entry) => entry && typeof entry.characterId === 'string' && entry.characterId)
            .map((entry) => [entry.characterId, entry])
    );
    let backfilledMissingImages = false;
    const isMissingOrPlaceholderImage = (url) => {
        if (!url || typeof url !== 'string') return true;
        const trimmed = url.trim().toLowerCase();
        return !trimmed || trimmed === 'deadcharacter.png' || trimmed === 'deadcharacter-remaster.png' || trimmed.includes('deadcharacter');
    };

    const withSeedImageFallback = (entry) => {
        const characterId = entry && typeof entry.characterId === 'string' ? entry.characterId : '';
        const seedEntry = characterId ? defaultByCharacterId.get(characterId) : null;
        const storedFace = typeof entry?.facePicture === 'string' ? entry.facePicture.trim() : '';
        const seedFace = typeof seedEntry?.facePicture === 'string' ? seedEntry.facePicture.trim() : '';
        let nextEntry = entry;
        if (isMissingOrPlaceholderImage(storedFace) && !isMissingOrPlaceholderImage(seedFace)) {
            backfilledMissingImages = true;
            nextEntry = {
                ...nextEntry,
                facePicture: seedFace,
            };
        }
        const seedSkillsById = new Map(
            (Array.isArray(seedEntry?.skills) ? seedEntry.skills : [])
                .filter((skill) => skill && typeof skill.id === 'string' && skill.id)
                .map((skill) => [skill.id, skill])
        );
        const skills = Array.isArray(nextEntry?.skills) ? nextEntry.skills : [];
        if (!seedSkillsById.size || !skills.length) {
            return nextEntry;
        }
        let changedSkills = false;
        const nextSkills = skills.map((skill) => {
            const seedSkill = skill?.id ? seedSkillsById.get(skill.id) : null;
            const storedImage = typeof skill?.skillimage === 'string' ? skill.skillimage.trim() : '';
            const seedImage = typeof seedSkill?.skillimage === 'string' ? seedSkill.skillimage.trim() : '';
            if (!isMissingOrPlaceholderImage(storedImage) || isMissingOrPlaceholderImage(seedImage)) {
                return skill;
            }
            changedSkills = true;
            return {
                ...skill,
                skillimage: seedImage,
            };
        });
        if (changedSkills) {
            backfilledMissingImages = true;
            nextEntry = {
                ...nextEntry,
                skills: nextSkills,
            };
        }
        return nextEntry;
    };
    // The stored roster is the playable roster, in roster index order: characters made in the
    // ACP stay in it, and characters new to the code join at the end.
    const storedCharacters = storedState.characters.filter((entry) => entry && typeof entry === 'object');
    const storedIds = new Set(
        storedCharacters
            .map((entry) => (typeof entry.characterId === 'string' ? entry.characterId : ''))
            .filter(Boolean)
    );
    // Outside a pending one-time migration, the stored (ACP-edited) character is kept as is, so
    // admin changes to art, balance and mechanics survive restarts and redeploys. Only missing or
    // placeholder images fall back to the seed's.
    const migratedStoredCharacters = storedCharacters.map((entry) => {
        const characterId = typeof entry.characterId === 'string' ? entry.characterId : '';
        const seedEntry = characterId ? defaultByCharacterId.get(characterId) : null;
        let nextEntry = entry;
        if (seedEntry) {
            pendingMigrations
                .filter((migration) => migration.characterIds.includes(characterId))
                .forEach((migration) => { nextEntry = migration.apply(nextEntry, seedEntry); });
        }
        return withSeedImageFallback(nextEntry);
    });
    const newDefaultCharacters = defaultCharacters.filter(
        (entry) => entry && typeof entry.characterId === 'string' && !storedIds.has(entry.characterId)
    );
    const droppedInvalidEntries = storedCharacters.length !== storedState.characters.length;
    const contentChanged = JSON.stringify(migratedStoredCharacters) !== JSON.stringify(storedCharacters);
    if (!pendingMigrations.length && !newDefaultCharacters.length && !backfilledMissingImages &&
        !droppedInvalidEntries && !contentChanged) {
        return storedState.characters;
    }

    const mergedCharacters = [...migratedStoredCharacters, ...newDefaultCharacters];
    const now = new Date();
    const updates = [
        appStateCollection.updateOne(
            { key: CHARACTERS_STATE_KEY },
            { $set: { key: CHARACTERS_STATE_KEY, characters: mergedCharacters, updatedAt: now } },
            { upsert: true }
        ),
    ];
    if (pendingMigrations.length) {
        updates.push(appStateCollection.updateOne(
            { key: CHARACTER_MIGRATIONS_STATE_KEY },
            {
                $set: {
                    key: CHARACTER_MIGRATIONS_STATE_KEY,
                    ...completedMigrationFields(pendingMigrations, now),
                    updatedAt: now,
                },
            },
            { upsert: true }
        ));
    }
    await Promise.all(updates);
    return mergedCharacters;
};

const resolveNewsChangeAssets = (entry = {}) => {
    const characterId = typeof entry.characterId === 'string' ? entry.characterId.trim() : '';
    const skillId = typeof entry.skillId === 'string' ? entry.skillId.trim() : '';
    const characterName = typeof entry.characterName === 'string' ? entry.characterName.trim() : '';
    const skillName = typeof entry.skillName === 'string' ? entry.skillName.trim() : '';

    const character = characterCatalog.find((item) =>
        (characterId && item.characterId === characterId) ||
        (characterName && item.name.toLowerCase() === characterName.toLowerCase())
    );
    const skill = character && character.skills
        ? character.skills.find((item) =>
            (skillId && item.id === skillId) ||
            (skillName && item.name.toLowerCase() === skillName.toLowerCase())
        )
        : null;

    return {
        characterId: character ? character.characterId : characterId,
        characterName: character ? character.name : characterName,
        facePicture: character ? character.facePicture : '',
        skillId: skill ? skill.id : skillId,
        skillName: skill ? skill.name : skillName,
        skillimage: skill ? skill.skillimage : '',
    };
};

const normalizeNewsChanges = (value) =>
    (Array.isArray(value) ? value : [])
        .map((entry) => {
            if (typeof entry === 'string') {
                const text = entry.trim();
                return text ? { text } : null;
            }
            if (!entry || typeof entry !== 'object') {
                return null;
            }
            const text = typeof entry.text === 'string' ? entry.text.trim() : '';
            if (!text) {
                return null;
            }
            const assets = resolveNewsChangeAssets(entry);
            return {
                text,
                changeType:
                    typeof entry.changeType === 'string' && entry.changeType.trim()
                        ? entry.changeType.trim().toLowerCase()
                        : '',
                characterId: assets.characterId,
                characterName: assets.characterName,
                facePicture: assets.facePicture,
                skillId: assets.skillId,
                skillName: assets.skillName,
                skillimage: assets.skillimage,
            };
        })
        .filter(Boolean)
        .slice(0, 200);

const NEWS_CHANGE_TAGS = ['buff', 'nerf', 'adjustment', 'rework'];

const cleanNewsString = (value, maxLength) =>
    (typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '').slice(0, maxLength);

// News images are links to pictures hosted elsewhere (https) or files the site serves itself.
const cleanNewsImageUrl = (value) => {
    const url = cleanNewsString(value, 600);
    if (/^https:\/\/[^\s"'<>\\]+$/i.test(url)) return url;
    if (/^\/?[A-Za-z0-9_\-/.]+\.(png|jpe?g|gif|webp)$/i.test(url) && !url.includes('..')) return url;
    return '';
};

// Name, portrait and skill pictures follow the current roster, so a renamed skill or new art shows in old
// posts too. The copy saved with the post is the fallback for a character that is no longer listed.
const resolveNewsCharacter = (entry = {}) => {
    const characterId = cleanNewsString(entry.characterId, 120);
    const character = characterId ? characterCatalog.find((item) => item.characterId === characterId) : null;
    return {
        character,
        characterId,
        characterName: character ? character.name : cleanNewsString(entry.characterName, 120),
        facePicture: character ? character.facePicture : cleanNewsImageUrl(entry.facePicture),
    };
};

const normalizeNewsChangeSkill = (entry, character) => {
    if (!entry || typeof entry !== 'object') return null;
    const text = cleanNewsString(entry.text, 2000);
    if (!text) return null;
    const skillId = cleanNewsString(entry.skillId, 120);
    if (skillId === 'general') {
        return { skillId, skillName: 'General', skillimage: '', text };
    }
    const known = character
        ? (skillId === 'passive' ? character.passive : (character.skills || []).find((skill) => skill.id === skillId))
        : null;
    const skillName = known ? known.name : cleanNewsString(entry.skillName, 120);
    if (!skillId && !skillName) return null;
    return {
        skillId,
        skillName: skillName || skillId,
        skillimage: known ? known.skillimage || '' : cleanNewsImageUrl(entry.skillimage),
        text,
    };
};

const normalizeNewsBlock = (entry) => {
    if (!entry || typeof entry !== 'object') return null;
    const type = typeof entry.type === 'string' ? entry.type.trim().toLowerCase() : 'paragraph';
    if (type === 'divider') return { type, text: '' };
    if (type === 'paragraph') {
        const text = typeof entry.text === 'string' ? entry.text.trim() : '';
        return text ? { type, text } : null;
    }
    if (type === 'image') {
        const url = cleanNewsImageUrl(entry.url);
        return url ? { type, url, caption: cleanNewsString(entry.caption, 300) } : null;
    }
    if (type === 'release') {
        const resolved = resolveNewsCharacter(entry);
        if (!resolved.characterId && !resolved.characterName) return null;
        return {
            type,
            characterId: resolved.characterId,
            characterName: resolved.characterName,
            facePicture: resolved.facePicture,
            description: cleanNewsString(entry.description, 1500),
            note: cleanNewsString(entry.note, 300),
        };
    }
    if (type === 'changes') {
        const resolved = resolveNewsCharacter(entry);
        if (!resolved.characterId && !resolved.characterName) return null;
        const tag = typeof entry.tag === 'string' ? entry.tag.trim().toLowerCase() : '';
        return {
            type,
            characterId: resolved.characterId,
            characterName: resolved.characterName,
            facePicture: resolved.facePicture,
            tag: NEWS_CHANGE_TAGS.includes(tag) ? tag : '',
            why: cleanNewsString(entry.why, 500),
            skills: (Array.isArray(entry.skills) ? entry.skills : [])
                .map((skill) => normalizeNewsChangeSkill(skill, resolved.character))
                .filter(Boolean)
                .slice(0, 12),
        };
    }
    return null;
};

const normalizeNewsBlocks = (value, fallbackContent) => {
    if (Array.isArray(value) && value.length) {
        return value
            .map(normalizeNewsBlock)
            .filter(Boolean)
            .slice(0, 200);
    }
    if (typeof fallbackContent === 'string' && fallbackContent.trim()) {
        return fallbackContent
            .split(/\r?\n\r?\n+/)
            .map((chunk) => {
                const trimmed = chunk.trim();
                if (trimmed === '---' || trimmed === '___') {
                    return { type: 'divider', text: '' };
                }
                return { type: 'paragraph', text: trimmed };
            })
            .filter((b) => b.type === 'divider' || b.text);
    }
    return [];
};

const serializeNewsPost = (post = {}) => {
    const rawContent = typeof post.content === 'string' ? post.content : '';
    const paragraphs = normalizeNewsParagraphs(post.paragraphs || rawContent);
    const blocks = normalizeNewsBlocks(post.blocks, rawContent || paragraphs.join('\n\n'));
    return {
        id: post._id ? String(post._id) : '',
        title: typeof post.title === 'string' ? post.title : 'Untitled Post',
        paragraphs,
        changes: normalizeNewsChanges(post.changes),
        blocks,
        author: typeof post.author === 'string' ? post.author : 'Unknown',
        // Supporters only: hidden from everyone except supporters (any tier) and staff.
        supportersOnly: post.supportersOnly === true,
        createdAt: post.createdAt || null,
        updatedAt: post.updatedAt || null,
    };
};

const canReadSupporterNews = (user) => Boolean(user) &&
    (isSupporter(user) || ['admin', 'global_moderator', 'moderator'].includes(String(user.role || '').trim().toLowerCase()));

const buildPublicClanProfile = async (requestedClanName = '') => {
    const normalizedRequestedName = typeof requestedClanName === 'string' ? requestedClanName.trim().toLowerCase() : '';
    if (!normalizedRequestedName) {
        return null;
    }

    const users = await usersCollection
        .find(
            {},
            {
                projection: {
                    username: 1,
                    createdAt: 1,
                    profile: 1,
                },
            }
        )
        .toArray();

    const clanMap = new Map();
    users.forEach((user = {}) => {
        const normalizedUser = {
            username: user.username,
            createdAt: user.createdAt,
            profile: normalizeUserProfile(user),
        };
        const clan = normalizedUser.profile.clan;
        if (!clan || !clan.name) {
            return;
        }

        const clanKey = String(clan.name || '').trim().toLowerCase();
        if (!clanKey) {
            return;
        }

        if (!clanMap.has(clanKey)) {
            clanMap.set(clanKey, {
                key: clanKey,
                name: clan.name,
                abbreviation: clan.abbreviation || '',
                avatarUrl: clan.avatarUrl || '',
                bio: clan.bio || '',
                experiencePoints: Math.max(0, Number(clan.experiencePoints) || 0),
                createdBy: clan.createdBy || '',
                createdAt: clan.createdAt || normalizedUser.createdAt || null,
                totalLevel: 0,
                totalExperiencePoints: 0,
                totalWins: 0,
                totalLosses: 0,
                members: [],
            });
        }

        const bucket = clanMap.get(clanKey);
        const ladder = normalizedUser.profile.ladder || {};
        bucket.name = bucket.name || clan.name;
        bucket.abbreviation = bucket.abbreviation || clan.abbreviation || '';
        bucket.avatarUrl = bucket.avatarUrl || clan.avatarUrl || '';
        bucket.bio = bucket.bio || clan.bio || '';
        bucket.experiencePoints = Math.max(
            Number(bucket.experiencePoints) || 0,
            Number(clan.experiencePoints) || 0
        );
        bucket.createdBy = bucket.createdBy || clan.createdBy || '';
        bucket.createdAt = bucket.createdAt || clan.createdAt || normalizedUser.createdAt || null;
        bucket.totalLevel += Number(ladder.level) || 0;
        bucket.totalExperiencePoints += Number(ladder.experiencePoints) || 0;
        bucket.totalWins += Number(ladder.wins) || 0;
        bucket.totalLosses += Number(ladder.losses) || 0;
        bucket.members.push({
            username: normalizedUser.username,
            avatarUrl: normalizedUser.profile.avatarUrl || DEFAULT_PROFILE_AVATAR,
            level: Number(ladder.level) || 1,
            joinedAt: clan.joinedAt || null,
            rankKey: clan.rankKey || 'member',
            rank: clan.rank || resolveBaseClanRankLabel(clan.rankKey || 'member'),
        });
    });

    const clans = Array.from(clanMap.values()).sort((left, right) => {
        const leftClanLadder = deriveLadderStateFromExperience(left.experiencePoints || 0);
        const rightClanLadder = deriveLadderStateFromExperience(right.experiencePoints || 0);
        if (rightClanLadder.level !== leftClanLadder.level) {
            return rightClanLadder.level - leftClanLadder.level;
        }
        if ((right.experiencePoints || 0) !== (left.experiencePoints || 0)) {
            return (right.experiencePoints || 0) - (left.experiencePoints || 0);
        }
        return String(left.name || '').localeCompare(String(right.name || ''));
    });

    const targetClan = clans.find((entry) => entry.key === normalizedRequestedName);
    if (!targetClan) {
        return null;
    }

    const ladderRank = clans.findIndex((entry) => entry.key === targetClan.key) + 1;
    const totalGames = targetClan.totalWins + targetClan.totalLosses;
    const winPercentage = totalGames > 0 ? Number(((targetClan.totalWins / totalGames) * 100).toFixed(2)) : 0;
    const rankOrder = {
        clanLeader: 0,
        leader: 1,
        captain: 2,
        lieutenant: 3,
        member: 4,
        trial: 5,
    };

    targetClan.members.sort((left, right) => {
        const leftRankOrder =
            Object.prototype.hasOwnProperty.call(rankOrder, left.rankKey) ? rankOrder[left.rankKey] : rankOrder.member;
        const rightRankOrder =
            Object.prototype.hasOwnProperty.call(rankOrder, right.rankKey)
                ? rankOrder[right.rankKey]
                : rankOrder.member;
        if (leftRankOrder !== rightRankOrder) {
            return leftRankOrder - rightRankOrder;
        }
        return String(left.username || '').localeCompare(String(right.username || ''));
    });

    const clanLadderState = deriveLadderStateFromExperience(targetClan.experiencePoints || 0);

    return {
        name: targetClan.name,
        abbreviation: targetClan.abbreviation,
        avatarUrl: targetClan.avatarUrl,
        bio: targetClan.bio,
        createdBy: targetClan.createdBy,
        createdAt: targetClan.createdAt,
        ladder: {
            level: clanLadderState.level,
            experiencePoints: Math.max(0, targetClan.totalExperiencePoints || 0),
            clanExperiencePoints: Math.max(0, targetClan.experiencePoints || 0),
            experienceIntoLevel: clanLadderState.experienceIntoLevel,
            experienceForNextLevel: clanLadderState.experienceForNextLevel,
            experienceToNextLevel: clanLadderState.experienceToNextLevel,
            ladderRank: ladderRank > 0 ? ladderRank : null,
            wins: Math.max(0, targetClan.totalWins || 0),
            losses: Math.max(0, targetClan.totalLosses || 0),
            winPercentage,
        },
        members: targetClan.members,
    };
};

const buildSidebarLeaderboards = async () => {
    const users = await usersCollection
        .find(
            {},
            {
                projection: {
                    username: 1,
                    profile: 1,
                },
            }
        )
        .toArray();

    const normalizedUsers = users.map((user) => ({
        username: user.username,
        profile: normalizeUserProfile(user),
    }));

    const byNumberDescThenName = (getValue) => (left, right) => {
        const leftValue = Number(getValue(left)) || 0;
        const rightValue = Number(getValue(right)) || 0;
        if (rightValue !== leftValue) {
            return rightValue - leftValue;
        }
        return String(left.username || '').localeCompare(String(right.username || ''));
    };

    const topPlayerLevels = normalizedUsers
        .slice()
        .sort(byNumberDescThenName((entry) => entry.profile.ladder.level))
        .slice(0, 10)
        .map((entry) => ({
            username: entry.username,
            value: entry.profile.ladder.level,
            progressPercent: getLevelProgressPercent(
                entry.profile.ladder.experienceIntoLevel,
                entry.profile.ladder.experienceForNextLevel,
                entry.profile.ladder.level
            ),
        }));

    const topCurrentStreaks = normalizedUsers
        .slice()
        .sort(byNumberDescThenName((entry) => entry.profile.ladder.streak))
        .slice(0, 10)
        .map((entry) => ({
            username: entry.username,
            value: entry.profile.ladder.streak,
        }));

    const topWins = normalizedUsers
        .slice()
        .sort(byNumberDescThenName((entry) => entry.profile.ladder.wins))
        .slice(0, 10)
        .map((entry) => ({
            username: entry.username,
            value: entry.profile.ladder.wins,
        }));

    const topHighestStreaks = normalizedUsers
        .slice()
        .sort(byNumberDescThenName((entry) => entry.profile.ladder.highestStreak))
        .slice(0, 20)
        .map((entry) => ({
            username: entry.username,
            value: entry.profile.ladder.highestStreak,
        }));

    const clansByName = new Map();
    normalizedUsers.forEach((entry) => {
        const clan = entry.profile.clan;
        const clanName = typeof clan?.name === 'string' ? clan.name.trim() : '';
        if (!clanName) {
            return;
        }
        const existing = clansByName.get(clanName) || {
            clanName,
            abbreviation: typeof clan?.abbreviation === 'string' ? clan.abbreviation.trim() : '',
            value: 0,
            members: 0,
            clanExperiencePoints: 0,
        };
        existing.clanExperiencePoints = Math.max(
            Number(existing.clanExperiencePoints) || 0,
            Number(clan?.experiencePoints) || 0
        );
        const clanLadderState = deriveLadderStateFromExperience(existing.clanExperiencePoints);
        existing.value = clanLadderState.level;
        existing.progressPercent = getLevelProgressPercent(
            clanLadderState.experienceIntoLevel,
            clanLadderState.experienceForNextLevel,
            clanLadderState.level
        );
        existing.members += 1;
        if (!existing.abbreviation && typeof clan?.abbreviation === 'string') {
            existing.abbreviation = clan.abbreviation.trim();
        }
        clansByName.set(clanName, existing);
    });

    const topClanLevels = Array.from(clansByName.values())
        .sort((left, right) => {
            if (right.value !== left.value) {
                return right.value - left.value;
            }
            if ((right.clanExperiencePoints || 0) !== (left.clanExperiencePoints || 0)) {
                return (right.clanExperiencePoints || 0) - (left.clanExperiencePoints || 0);
            }
            return left.clanName.localeCompare(right.clanName);
        })
        .slice(0, 10);

    return {
        topPlayerLevels,
        topClanLevels,
        topCurrentStreaks,
        topWins,
        topHighestStreaks,
    };
};

const backfillUserProfiles = async () => {
    const cursor = usersCollection.find(
        {},
        {
            projection: {
                _id: 1,
                username: 1,
                usernameLower: 1,
                createdAt: 1,
                profile: 1,
                savedTeamIndices: 1,
                rosterRevision: 1,
            },
        }
    );

    while (await cursor.hasNext()) {
        const user = await cursor.next();
        if (!user) {
            continue;
        }
        const normalizedProfile = normalizeUserProfile(user);
        const rosterRevision = 'ten-character-roster-v1';
        const needsRosterMigration = user.rosterRevision !== rosterRevision;
        const oldTeam = Array.isArray(user.savedTeamIndices) ? user.savedTeamIndices : [];
        const remappedTeam = needsRosterMigration
            ? oldTeam.map((index) => ACTIVE_ROSTER_IDS.indexOf(CANONICAL_ROSTER_ORDER[index]))
            : oldTeam;
        const nextSavedTeamIndices = remappedTeam.length === 3 &&
            remappedTeam.every((index) => Number.isInteger(index) && index >= 0) &&
            new Set(remappedTeam).size === 3 ? remappedTeam : [];
        const nextUsernameLower =
            typeof user.username === 'string' ? user.username.trim().toLowerCase() : '';
        const needsProfile =
            JSON.stringify(user.profile || null) !== JSON.stringify(normalizedProfile);
        const needsSavedTeams = !Array.isArray(user.savedTeamIndices) || needsRosterMigration;
        const needsUsernameLower = user.usernameLower !== nextUsernameLower;
        if (!needsProfile && !needsSavedTeams && !needsUsernameLower) {
            continue;
        }
        await usersCollection.updateOne(
            { _id: user._id },
            {
                $set: {
                    usernameLower: nextUsernameLower,
                    profile: normalizedProfile,
                    savedTeamIndices: nextSavedTeamIndices,
                    rosterRevision,
                },
            }
        );
    }

    await recalculatePlayerLadderStandings();
};

const buildCharacterFaceMap = () =>
    new Map(
        (Array.isArray(charactersData) ? charactersData : [])
            .filter((character) => character && typeof character === 'object')
            .map((character) => {
                const key = character.characterId || character.id || character.name;
                if (!key) return null;
                return [key, character.facePicture || ''];
            })
            .filter(Boolean)
    );

const buildCharacterSummaryMap = () =>
    new Map(
        (Array.isArray(charactersData) ? charactersData : [])
            .filter((character) => character && typeof character === 'object')
            .map((character) => {
                const key = character.characterId || character.id || character.name;
                if (!key) return null;
                return [
                    key,
                    {
                        characterId: key,
                        label: character.name || key,
                        facePicture: character.facePicture || '',
                    },
                ];
            })
            .filter(Boolean)
    );

const normalizeLatestCharacterReleases = (entries = []) => {
    const characterMap = buildCharacterSummaryMap();
    const defaults = Array.isArray(LATEST_CHARACTER_RELEASES) ? LATEST_CHARACTER_RELEASES : [];
    return [0, 1, 2].map((index) => {
        const entry = Array.isArray(entries) ? entries[index] || {} : {};
        const fallback = defaults[index] || { label: '', characterId: '' };
        const requestedCharacterId =
            typeof entry?.characterId === 'string' ? entry.characterId.trim() : '';
        const character = requestedCharacterId ? characterMap.get(requestedCharacterId) : null;
        if (character) {
            return {
                label: character.label,
                characterId: character.characterId,
                facePicture: character.facePicture,
            };
        }
        return {
            label: fallback.label || '',
            characterId: '',
            facePicture: '',
        };
    });
};

const getLatestCharacterReleases = async () => {
    if (!appStateCollection) {
        return normalizeLatestCharacterReleases(LATEST_CHARACTER_RELEASES);
    }
    const state = await appStateCollection.findOne({ key: LATEST_CHARACTER_RELEASES_STATE_KEY });
    const entries =
        state && Array.isArray(state.releases)
            ? state.releases
            : state?.value && Array.isArray(state.value.releases)
            ? state.value.releases
            : LATEST_CHARACTER_RELEASES;
    return normalizeLatestCharacterReleases(entries);
};

// Every request (including each image and stylesheet) checks maintenance mode, so the
// flag is cached briefly instead of costing a database round trip per file.
const MAINTENANCE_MODE_CACHE_MS = 5000;
let maintenanceModeCache = { value: false, expiresAt: 0 };

const invalidateMaintenanceModeCache = () => {
    maintenanceModeCache = { value: false, expiresAt: 0 };
};

const getMaintenanceModeState = async () => {
    if (!appStateCollection) {
        return false;
    }
    if (Date.now() < maintenanceModeCache.expiresAt) {
        return maintenanceModeCache.value;
    }
    const state = await appStateCollection.findOne({ key: MAINTENANCE_MODE_STATE_KEY });
    maintenanceModeCache = { value: Boolean(state?.enabled), expiresAt: Date.now() + MAINTENANCE_MODE_CACHE_MS };
    return maintenanceModeCache.value;
};

const parseSessionTokenFromRequest = (req = {}) => {
    const cookies = String(req.headers?.cookie || '')
        .split(';')
        .reduce((acc, part) => {
            const [rawKey, ...rawValueParts] = String(part).split('=');
            const key = rawKey ? rawKey.trim() : '';
            if (!key) {
                return acc;
            }
            acc[key] = decodeURIComponent(rawValueParts.join('=').trim() || '');
            return acc;
        }, {});
    return cookies[SESSION_COOKIE_NAME] || '';
};

const getSessionUserFromRequest = async (req = {}) => {
    const token = parseSessionTokenFromRequest(req);
    if (!token) {
        return null;
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await usersCollection.findOne({ username: decoded.username });
        return user && (Number(decoded.sessionVersion) || 0) === (Number(user.sessionVersion) || 0) ? user : null;
    } catch (error) {
        return null;
    }
};

const renderMaintenancePage = () => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Naruto-Arena Maintenance</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: linear-gradient(180deg, #fff4cd 0%, #f5dd9e 34%, #f7b44a 100%);
      color: #15110b;
      font-family: Arial, sans-serif;
    }
    .panel {
      width: min(90vw, 560px);
      padding: 32px 28px;
      border: 4px solid #16120d;
      background: #fff7de;
      box-shadow: 10px 10px 0 rgba(0, 0, 0, 0.95);
      text-align: center;
    }
    h1 {
      margin: 0 0 12px;
      font-size: 32px;
    }
    p {
      margin: 0;
      font-size: 20px;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="panel">
    <h1>Maintenance Mode</h1>
    <p>This game is under maintenance.</p>
  </div>
</body>
</html>`;

const allowedOrigins = (
    process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:4000,https://localhost:4001'
)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);
// Security headers go before the static handler so pages get them too, not only the API.
app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: false,
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
                fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
                imgSrc: ["'self'", 'data:', '*'],
                // Background music streams from archive.org, which redirects to its storage hosts.
                mediaSrc: ["'self'", 'https://archive.org', 'https://*.archive.org'],
                connectSrc: ["'self'", ...allowedOrigins],
                objectSrc: ["'none'"],
                frameAncestors: ["'self'"],
                baseUri: ["'self'"],
                formAction: ["'self'"],
            },
        },
    })
);
app.use(async (req, res, next) => {
    const protectedAdminPages = new Set([
        '/admin',
        '/admin.html',
        '/charactereditor',
        '/charactereditor.html',
        '/charactercreator',
        '/charactercreator.html',
        '/globalmoderator-acp.html',
        '/editmission',
        '/editmission.html',
        '/newspost',
        '/newspost.html',
        '/playeraccounts',
        '/playeraccounts.html',
        '/winrates',
        '/winrates.html',
        '/statistics',
        '/statistics.html',
    ]);
    if (!protectedAdminPages.has(req.path)) {
        return next();
    }

    try {
        const cookies = String(req.headers?.cookie || '')
            .split(';')
            .reduce((acc, part) => {
                const [rawKey, ...rawValueParts] = String(part).split('=');
                const key = rawKey ? rawKey.trim() : '';
                if (!key) {
                    return acc;
                }
                acc[key] = decodeURIComponent(rawValueParts.join('=').trim() || '');
                return acc;
            }, {});
        const token = cookies[SESSION_COOKIE_NAME];
        if (!token) {
            return res.redirect('/');
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await usersCollection.findOne({ username: decoded.username });
        if (!user || (Number(decoded.sessionVersion) || 0) !== (Number(user.sessionVersion) || 0)) {
            return res.redirect('/');
        }

        const role = String(user.role || '').trim().toLowerCase();
        if (role === 'admin') return next();
        if (role === 'global_moderator') {
            if (req.path === '/admin' || req.path === '/admin.html') {
                return res.sendFile(path.join(__dirname, 'globalmoderator-acp.html'));
            }
            if (['/charactercreator', '/charactercreator.html', '/globalmoderator-acp.html'].includes(req.path)) {
                return next();
            }
        }

        return res.redirect('/');
    } catch (error) {
        return res.redirect('/');
    }
});
app.use(async (req, res, next) => {
    try {
        const maintenanceEnabled = await getMaintenanceModeState();
        if (!maintenanceEnabled) {
            return next();
        }

        const requestPath = String(req.path || '');
        const adminBypassPaths = new Set(['/newspost', '/newspost.html', '/api/login', '/health']);
        if (adminBypassPaths.has(requestPath)) {
            return next();
        }

        const sessionUser = await getSessionUserFromRequest(req);
        if (sessionUser && String(sessionUser.role || '').trim().toLowerCase() === 'admin') {
            return next();
        }

        if (requestPath.startsWith('/api/')) {
            return res.status(503).json({
                error: 'This game is under maintenance.',
                maintenance: true,
            });
        }

        if (req.method === 'GET' || req.method === 'HEAD') {
            return res.status(503).type('html').send(renderMaintenancePage());
        }

        return res.status(503).json({
            error: 'This game is under maintenance.',
            maintenance: true,
        });
    } catch (error) {
        return next();
    }
});

app.get('/characters.js', (req, res) => {
    res.type('application/javascript');
    res.send(charactersBrowserScript);
});

const STATIC_MEDIA_PATTERN = /\.(png|jpe?g|gif|webp|svg|ico|ttf|otf|woff2?|mp3|ogg|wav)$/i;
// Only the client is downloadable: pages, styles, media, and the browser scripts the
// pages load. Server code, data, tests, docs and config stay private. A new client
// script must be added here or it will 404.
const PUBLIC_ROOT_SCRIPTS = new Set([
    'account-client.js',
    'admin-page.js',
    'changeavatar.js',
    'characters-page.js',
    'editmission.js',
    'home-nav.js',
    'leaderboards-page.js',
    'missions-page.js',
    'nav-account.js',
    'selection-page.js',
    'winrates.js',
    'admin-shop.js',
    'admin-skins.js',
    'admin-mastery.js',
    'profile-mastery.js',
    'admin-statistics.js',
    'admin-players.js',
    'border-fit.js',
    'character-builder-checks.js',
    'character-rules-editor.js',
    'character-rules-vocab.js',
    'character-test-bench.js',
    'character-builder.js',
    'character-sentences.js',
    'character-images.js',
    'character-tracker.js',
    'charactercreator.js',
    'charactereditor.js',
    'characters.js',
    'clanwars.js',
    'site.js',
    'mobile-layout.js',
    'nav.js',
    'news-author.js',
    'news-composer.js',
    'news-page.js',
    'news-render.js',
    'recovery-client.js',
    'roster-catalog.js',
    'script.js',
    'selectionHub.js',
    'selectionRewards.js',
    'selectionSpin.js',
    'selectionStore.js',
    'selectionWar.js',
    'skill-description-format.js',
    'skill-visibility.js',
    'status-display.js',
    'tower.js',
]);
const PUBLIC_MEDIA_DIRS = new Set(['assets', 'avatars', 'borders', 'hats', 'sounds']);
const isPublicStaticPath = (requestPath = '') => {
    let decoded;
    try {
        decoded = decodeURIComponent(String(requestPath));
    } catch (error) {
        return false;
    }
    const segments = decoded.split('/').filter(Boolean);
    if (!segments.length) return true;
    if (segments.some((segment) => segment.startsWith('.') || segment.includes('\\'))) return false;
    const fileName = segments[segments.length - 1];
    if (segments.length > 1) {
        return PUBLIC_MEDIA_DIRS.has(segments[0]) && STATIC_MEDIA_PATTERN.test(fileName);
    }
    return /\.(html|css)$/i.test(fileName) || STATIC_MEDIA_PATTERN.test(fileName) || PUBLIC_ROOT_SCRIPTS.has(fileName);
};
const serveStaticFile = express.static(path.join(__dirname), {
    setHeaders(res, filePath) {
        if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
            // Always revalidate so deploys apply immediately, but let unchanged files answer
            // with a small 304 instead of a full re-download.
            res.set('Cache-Control', 'no-cache, private');
        } else if (STATIC_MEDIA_PATTERN.test(filePath)) {
            // Art, fonts and sounds only change on deploy; an hour of reuse keeps page
            // switches from revalidating hundreds of images (use ?v= to bust sooner).
            res.set('Cache-Control', 'public, max-age=3600');
        }
    },
});
app.use((req, res, next) => (isPublicStaticPath(req.path) ? serveStaticFile(req, res, next) : next()));
// Art uploaded in the Character Editor. A copy on disk (from npm run pull-characters) is served
// by the static handler above; otherwise it comes from the database. Names are content hashes,
// so a URL's image never changes.
app.get('/assets/character-art/:file', async (req, res, next) => {
    try {
        const art = await characterArtStore.find(req.params.file);
        if (!art) return next();
        res.set('Content-Type', art.mime);
        res.set('Cache-Control', 'public, max-age=31536000, immutable');
        return res.send(art.data);
    } catch (error) {
        return next(error);
    }
});
// Only image uploads need large bodies: ACP tools (character art, news, shop, skins) and the
// player avatar upload (a 2 MB image arrives as ~2.7 MB of base64). Everything else stays small
// so nobody can tie the server up with huge requests.
const LARGE_BODY_PATHS = [/^\/api\/admin(\/|$)/, /^\/api\/profile\/avatar\/upload$/];
const largeJson = express.json({ limit: '50mb' });
const smallJson = express.json({ limit: '1mb' });
app.use((req, res, next) => (LARGE_BODY_PATHS.some((pattern) => pattern.test(req.path)) ? largeJson : smallJson)(req, res, next));
app.use(express.urlencoded({ limit: '1mb', extended: true }));
app.use(cookieParser());
app.use(
    morgan('combined', {
        skip: () => process.env.NODE_ENV === 'test',
    })
);

const loginLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many login attempts. Please wait a moment and try again.' },
});

const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many registration attempts. Please wait a moment and try again.' },
});


const signSession = (user) =>
    jwt.sign(
        {
            sub: user._id?.toString?.() || user.username,
            username: user.username,
            role: user.role || 'player',
            sessionVersion: Number(user.sessionVersion) || 0,
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRY }
    );

const setSessionCookie = (res, token) => {
    res.cookie(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: !ALLOW_INSECURE_HTTP,
        sameSite: 'lax',
        maxAge: SESSION_MAX_AGE_MS,
    });
};

const clearSessionCookie = (res) => {
    res.clearCookie(SESSION_COOKIE_NAME, {
        httpOnly: true,
        secure: !ALLOW_INSECURE_HTTP,
        sameSite: 'lax',
    });
};

// Player-supplied image links go through a guarded download: public http(s) addresses only,
// 10 seconds, 8 MB (services/remoteImage.js).
const getRemoteImageBuffer = (url) => fetchRemoteImage(url);

const readPngDimensions = (buffer) => {
    if (buffer.length < 24) return null;
    if (
        buffer[0] !== 0x89 ||
        buffer[1] !== 0x50 ||
        buffer[2] !== 0x4e ||
        buffer[3] !== 0x47
    ) {
        return null;
    }
    return {
        width: buffer.readUInt32BE(16),
        height: buffer.readUInt32BE(20),
    };
};

const readGifDimensions = (buffer) => {
    if (buffer.length < 10) return null;
    const header = buffer.subarray(0, 6).toString('ascii');
    if (header !== 'GIF87a' && header !== 'GIF89a') {
        return null;
    }
    return {
        width: buffer.readUInt16LE(6),
        height: buffer.readUInt16LE(8),
    };
};

const readJpegDimensions = (buffer) => {
    if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
        return null;
    }
    let offset = 2;
    while (offset + 8 < buffer.length) {
        if (buffer[offset] !== 0xff) {
            offset += 1;
            continue;
        }
        const marker = buffer[offset + 1];
        const length = buffer.readUInt16BE(offset + 2);
        if (length < 2) return null;
        const isStartOfFrame =
            (marker >= 0xc0 && marker <= 0xc3) ||
            (marker >= 0xc5 && marker <= 0xc7) ||
            (marker >= 0xc9 && marker <= 0xcb) ||
            (marker >= 0xcd && marker <= 0xcf);
        if (isStartOfFrame) {
            return {
                height: buffer.readUInt16BE(offset + 5),
                width: buffer.readUInt16BE(offset + 7),
            };
        }
        offset += 2 + length;
    }
    return null;
};

const readWebpDimensions = (buffer) => {
    if (buffer.length < 30) return null;
    if (
        buffer.subarray(0, 4).toString('ascii') !== 'RIFF' ||
        buffer.subarray(8, 12).toString('ascii') !== 'WEBP'
    ) {
        return null;
    }
    const chunkType = buffer.subarray(12, 16).toString('ascii');
    if (chunkType === 'VP8X' && buffer.length >= 30) {
        return {
            width: 1 + buffer.readUIntLE(24, 3),
            height: 1 + buffer.readUIntLE(27, 3),
        };
    }
    if (chunkType === 'VP8 ' && buffer.length >= 30) {
        return {
            width: buffer.readUInt16LE(26) & 0x3fff,
            height: buffer.readUInt16LE(28) & 0x3fff,
        };
    }
    if (chunkType === 'VP8L' && buffer.length >= 25) {
        const bits = buffer.readUInt32LE(21);
        return {
            width: (bits & 0x3fff) + 1,
            height: ((bits >> 14) & 0x3fff) + 1,
        };
    }
    return null;
};

const getImageDimensionsFromBuffer = (buffer) =>
    readPngDimensions(buffer) ||
    readGifDimensions(buffer) ||
    readJpegDimensions(buffer) ||
    readWebpDimensions(buffer);

// Alpha only matters for shop borders, which sit over the avatar; formats we can't read report null.
// A GIF is transparent when any frame's Graphic Control Extension sets the transparency flag.
const gifHasTransparency = (buffer) => {
    for (let index = buffer.indexOf(0x21, 13); index !== -1 && index + 3 < buffer.length; index = buffer.indexOf(0x21, index + 1)) {
        if (buffer[index + 1] === 0xf9 && buffer[index + 2] === 0x04 && (buffer[index + 3] & 0x01)) return true;
    }
    return false;
};
const getImageAlphaFromBuffer = (buffer) => {
    if (buffer.length > 13 && buffer.subarray(0, 3).toString('ascii') === 'GIF') return gifHasTransparency(buffer);
    if (buffer.length > 26 && buffer.readUInt32BE(0) === 0x89504e47) {
        if (buffer[25] === 4 || buffer[25] === 6) return true;
        return buffer.includes(Buffer.from('tRNS'));
    }
    if (buffer.length > 30 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
        const chunkType = buffer.subarray(12, 16).toString('ascii');
        if (chunkType === 'VP8X') return Boolean(buffer[20] & 0x10);
        if (chunkType === 'VP8L') return Boolean((buffer.readUInt32LE(21) >> 28) & 1);
        return false;
    }
    return null;
};

const getImageFormatFromBuffer = (buffer) => {
    if (buffer.length > 8 && buffer.readUInt32BE(0) === 0x89504e47) return 'png';
    if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8) return 'jpeg';
    if (buffer.length > 6 && buffer.subarray(0, 3).toString('ascii') === 'GIF') return 'gif';
    if (buffer.length > 12 && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
    return '';
};

const inspectRemoteImage = async (url) => {
    const buffer = await getRemoteImageBuffer(url);
    const dimensions = getImageDimensionsFromBuffer(buffer);
    if (!dimensions) {
        throw new Error('Unsupported image format.');
    }
    return {
        ...dimensions,
        format: getImageFormatFromBuffer(buffer),
        hasAlpha: getImageAlphaFromBuffer(buffer),
    };
};

// Clan avatars are copied onto every member's profile, so they stay exact 100x100 links.
const validateAvatarUrl = async (url) => {
    const buffer = await getRemoteImageBuffer(url);
    const dimensions = getImageDimensionsFromBuffer(buffer);
    if (!dimensions) {
        throw new Error('Unsupported image format.');
    }
    if (dimensions.width !== 100 || dimensions.height !== 100) {
        throw new Error('Avatars must be exactly 100x100.');
    }
    return true;
};

// Returns what to store as the avatar: the URL itself when it is already 100x100, or a resized copy.
const prepareAvatarUrl = (url) => prepareAvatarFromRemote(url, getRemoteImageBuffer);

const validateBackgroundUrl = async (url) => {
    if (!url) {
        return true;
    }
    const buffer = await getRemoteImageBuffer(url);
    const dimensions = getImageDimensionsFromBuffer(buffer);
    if (!dimensions) {
        throw new Error('Unsupported image format.');
    }
    if (dimensions.width !== 770 || dimensions.height !== 560) {
        throw new Error('Backgrounds must be exactly 770x560.');
    }
    return true;
};

// Every authenticated request (including the 2-3s client polling loops used
// by matchmaking and in-match state) previously did a MongoDB round-trip
// just to re-fetch the user doc for the session. That round-trip dominates
// perceived lag on a hosted free-tier DB. Cache the resolved user briefly per
// token so bursts of polling requests reuse one lookup instead of one each.
const SESSION_CACHE_TTL_MS = 3000;
// Who is online, from signed-in requests (in memory; the ACP Statistics page reads it).
const presence = createPresenceTracker();
const sessionUserCache = new Map();

const getSessionUserCached = async (token) => {
    const cached = sessionUserCache.get(token);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.user;
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const rawUsername = String(decoded.username || '').trim();
    const user = await usersCollection.findOne({
        $or: [
            { username: rawUsername },
            { usernameLower: rawUsername.toLowerCase() },
            { username: new RegExp(`^${rawUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        ]
    });
    const validVersion = user && (Number(decoded.sessionVersion) || 0) === (Number(user.sessionVersion) || 0);
    const resolved = validVersion ? { ...serializeUserForClient(user), sessionVersion: Number(user.sessionVersion) || 0 } : null;
    sessionUserCache.set(token, { user: resolved, expiresAt: Date.now() + SESSION_CACHE_TTL_MS });
    return resolved;
};

const requireSession = async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    try {
        const token = req.cookies?.[SESSION_COOKIE_NAME];
        if (!token) {
            return res.status(401).json({ error: 'Unauthorized.' });
        }

        const authUser = await getSessionUserCached(token);
        if (!authUser) {
            return res.status(401).json({ error: 'Unauthorized.' });
        }

        req.authUser = authUser;
        presence.touch(authUser.username, { referer: req.get('referer') || '', path: req.originalUrl || req.path || '' });
        next();
    } catch (error) {
        if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
            clearSessionCookie(res);
            return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
        }
        console.error('Session lookup failed:', error.name);
        return res.status(503).json({ error: 'Unable to check your session. Please retry.' });
    }
};

const parseCookieHeader = (cookieHeader = '') => {
    if (typeof cookieHeader !== 'string' || !cookieHeader.trim()) return {};
    return cookieHeader.split(';').reduce((acc, part) => {
        const [rawKey, ...rawValueParts] = String(part).split('=');
        const key = rawKey ? rawKey.trim() : '';
        if (!key) return acc;
        const value = rawValueParts.join('=').trim();
        acc[key] = decodeURIComponent(value || '');
        return acc;
    }, {});
};

const getSessionUserFromToken = async (token) => {
    if (!token) return null;
    return getSessionUserCached(token);
};

const getMatchRoom = (matchId) => {
    const key = typeof matchId === 'string' ? matchId.trim() : '';
    if (!key) return null;
    if (!matchSocketRooms.has(key)) {
        matchSocketRooms.set(key, new Set());
    }
    return matchSocketRooms.get(key);
};

const removeSocketFromRoom = (ws) => {
    if (!ws || !ws.matchId) return;
    const room = matchSocketRooms.get(ws.matchId);
    if (!room) return;
    room.delete(ws);
    if (room.size === 0) {
        matchSocketRooms.delete(ws.matchId);
    }
};

const sendJsonToSocket = (ws, payload) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
        ws.send(JSON.stringify(payload));
        return true;
    } catch (error) {
        return false;
    }
};

const cloneSerializable = (value) => {
    if (value === null || value === undefined) return value;
    if (typeof structuredClone === 'function') {
        return structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
};

const CLIENT_SAFE_STATUS_METADATA_KEYS = new Set([
    '_destructibleDefenseRestoreTurnsLeft',
    'afflictionDamage',
    'banished',
    'bloodlineCostIncrease',
    'bloodlineCostReduction',
    'bonusDamageFromSourceNonAfflictionFlat',
    'bonusDamageFromSourceSkillsFlat',
    'cannotBeCleansed',
    'cannotBecomeInvulnerable',
    'cannotBeStunned',
    'cannotIgnoreStuns',
    'cannotReduceDamage',
    'cannotUseHarmfulSkills',
    'cannotUseHelpfulSkills',
    'cannotUseNonMentalSkills',
    'cannotUseNonStrategicSkills',
    'cannotUseSkillClasses',
    'cannotUseSkillIndices',
    'cannotUseSkills',
    'DamageDebuff',
    'damageBonusBySkillClass',
    'damageBonusFlat',
    'damageDebuffBySkillClass',
    'damageDebuffFlat',
    'damageReductionFlat',
    'damageTakenBonusBySkillClass',
    'damageTakenBonusFlat',
    'destructibleDefensePoints',
    'destructibleDefenseRestore',
    'facePictureOverride',
    'genjutsuCostIncrease',
    'genjutsuCostReduction',
    'harmful',
    'helpful',
    'ignoreEnemyInvulnerability',
    'ignoreInvulnerabilityForSkillIds',
    'ignoreInvulnerabilityFromSourceCharacterId',
    'ignoreInvulnerabilityFromSourceSkillIdsAny',
    'ignoreOngoingSourceStun',
    'invulnerable',
    'invulnerableToAffliction',
    'invulnerableToAllSkills',
    'invulnerableToHelpfulSkills',
    'invulnerableToNonAffliction',
    'invulnerableToNonStrategicSkills',
    'invulnerableToSkillClasses',
    'NonAfflictionDamageDebuff',
    'ninjutsuCostIncrease',
    'ninjutsuCostReduction',
    'nonAfflictionDamageDebuffFlat',
    'nonAfflictionDamageTakenBonusFlat',
    'nonMentalRandomCostIncrease',
    'ongoingClass',
    'overrideAllSkillsToAllRandom',
    'overrideAllSkillsToAllRandomSkillIdsAny',
    'passiveAwakening',
    'permanent',
    'randomCostIncrease',
    'randomCostIncreaseForSkillIds',
    'randomCostReduction',
    'randomCostReductionForSkillIds',
    'skillCostOverridesByRemainingTurns',
    'skillCostOverridesBySkillId',
    'skillDamageBonuses',
    'skillReplacements',
    // Tower augment cost discounts, mirrored by the battle client's cost display.
    'towerCostDiscount',
    'towerScroll',
    'skillReplacementsByRemainingTurns',
    'skillTargetOverrides',
    'sourceSkillName',
    'spent',
    'stackDelta',
    'stackMax',
    'stackMetadataKey',
    'statusIcon',
    // Stuns a unit turns into extra cost (stunsBecomeRandomCost), mirrored by the cost display.
    'stunLocksAsCost',
    'stunRandomCostIncrease',
    'taijutsuCostIncrease',
    'taijutsuCostReduction',
    'tooltipText',
    'tooltipTextTemplate',
    'turnEndDamage',
    'turnEndTrigger',
    'unpierceableDamageReductionFlat',
]);

const extractTooltipPlaceholderKeys = (template) => {
    if (typeof template !== 'string' || !template) return [];
    const matches = template.matchAll(/\{([a-zA-Z0-9_]+)\}/g);
    return Array.from(new Set(Array.from(matches, (match) => match[1]).filter(Boolean)));
};

const sanitizeStatusMetadataForClient = (metadata = {}) => {
    if (!metadata || typeof metadata !== 'object') return {};
    const sanitized = {};
    const safeKeys = new Set(CLIENT_SAFE_STATUS_METADATA_KEYS);
    extractTooltipPlaceholderKeys(metadata.tooltipTextTemplate).forEach((key) => safeKeys.add(key));
    extractTooltipPlaceholderKeys(
        metadata?.destructibleDefenseRestore?.pendingTooltipTextTemplate
    ).forEach((key) => safeKeys.add(key));
    safeKeys.forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(metadata, key)) {
            sanitized[key] = cloneSerializable(metadata[key]);
        }
    });
    return sanitized;
};

const shouldHideStatusFromViewer = ({ status, unitUsername, viewerUsername, revealInvisibleSkills = false }) => {
    const metadata = status?.metadata || {};
    if (Boolean(metadata.hideTooltip)) {
        return true;
    }
    // Counters are hidden from the other side unless the skill says it is visible (visibleCounter).
    const isCounterEffect = !metadata.visibleCounter && Object.keys(metadata).some((key) => /^counter[A-Z]/.test(key));
    const counterOwnerUsername = status?.sourceUsername || unitUsername;
    if (isCounterEffect && viewerUsername !== counterOwnerUsername && !revealInvisibleSkills) {
        return true;
    }
    if (isCounterEffect && viewerUsername === counterOwnerUsername) {
        return false;
    }
    if (viewerUsername !== unitUsername && Boolean(metadata.hideTooltipFromEnemy) && !revealInvisibleSkills) {
        return true;
    }
    if (
        viewerUsername === unitUsername &&
        (Boolean(metadata.hideTooltipFromOwner) || Boolean(metadata.hideTooltipFromUnitOwner)) &&
        !revealInvisibleSkills
    ) {
        return true;
    }
    return false;
};

// How long a status lasts, in the turn ends that count it down, from the viewer's side.
// Mirrors the engine's ticking: a status counts down at the end of its anchor player's turns
// (owner by default, source for 'source_turn', every turn for 'any_turn'), and a fresh status
// skips its first count.
const describeStatusDuration = ({ status, unitUsername, viewerUsername, currentTurn }) => {
    const metadata = status?.metadata || {};
    const remaining = Math.max(0, Number(status?.remainingTurns) || 0);
    if (remaining >= 99 || metadata.infiniteDuration || metadata.passive) return { permanent: true };
    const anchor = metadata.turnDurationAnchor;
    const anchorUsername = anchor === 'any_turn'
        ? null
        : anchor === 'source_turn' ? (status?.sourceUsername || unitUsername) : unitUsername;
    const turnEnds = remaining +
        (status?.fresh && !metadata.triggerOnApply ? 1 : 0) +
        (metadata.skipFirstTurnEndTick && !metadata._skipFirstTurnEndTickConsumed ? 1 : 0);
    const whose = anchorUsername === null ? 'any' : anchorUsername === viewerUsername ? 'viewer' : 'opponent';
    return {
        permanent: false,
        whose,
        turnEnds,
        endsThisTurn: turnEnds === 1 && (whose === 'any' || anchorUsername === currentTurn),
    };
};

const sanitizeStatusForViewer = ({
    status, unitUsername, viewerUsername, revealInvisibleSkills = false,
    opponentUsername = null, opponentRevealsInvisible = false, currentTurn = null,
}) => {
    if (!status || typeof status !== 'object') return null;
    if (shouldHideStatusFromViewer({ status, unitUsername, viewerUsername, revealInvisibleSkills })) {
        return null;
    }
    const hiddenFromOpponent = Boolean(opponentUsername) && shouldHideStatusFromViewer({
        status, unitUsername, viewerUsername: opponentUsername, revealInvisibleSkills: opponentRevealsInvisible,
    });
    return {
        id: typeof status.id === 'string' ? status.id : '',
        remainingTurns: Math.max(0, Number(status.remainingTurns) || 0),
        sourceSkillId: typeof status.sourceSkillId === 'string' ? status.sourceSkillId : null,
        sourceUsername: typeof status.sourceUsername === 'string' ? status.sourceUsername : null,
        sourceSlot: Number.isInteger(status.sourceSlot) ? status.sourceSlot : null,
        metadata: sanitizeStatusMetadataForClient(status.metadata),
        // Presentation only: what the tooltip should say about this status.
        display: {
            duration: describeStatusDuration({ status, unitUsername, viewerUsername, currentTurn }),
            described: statusDisplay.chipsDescribeMetadata(status.metadata),
            ...(hiddenFromOpponent ? { hiddenFromOpponent: true } : {}),
        },
    };
};

const sanitizeUnitStateForViewer = ({
    unit, unitUsername, viewerUsername, revealInvisibleSkills = false,
    opponentUsername = null, opponentRevealsInvisible = false, currentTurn = null,
}) => {
    const statuses = Array.isArray(unit?.state?.statuses)
        ? unit.state.statuses
              .map((status) => sanitizeStatusForViewer({
                  status, unitUsername, viewerUsername, revealInvisibleSkills,
                  opponentUsername, opponentRevealsInvisible, currentTurn,
              }))
              .filter(Boolean)
        : [];
    const state = { statuses };
    if (unitUsername === viewerUsername) {
        state.cooldowns =
            unit?.state?.cooldowns && typeof unit.state.cooldowns === 'object'
                ? cloneSerializable(unit.state.cooldowns)
                : {};
        state.skillUses =
            unit?.state?.skillUses && typeof unit.state.skillUses === 'object'
                ? cloneSerializable(unit.state.skillUses)
                : {};
    }
    return state;
};

const teamRevealsInvisibleSkills = (board, username) =>
    (Array.isArray(board?.[username]) ? board[username] : []).some((unit) =>
        unit?.alive !== false &&
        (Array.isArray(unit?.state?.statuses) ? unit.state.statuses : []).some((status) =>
            (Number(status?.remainingTurns) || 0) > 0 &&
            Boolean(status?.metadata?.revealInvisibleSkills)
        )
    );
const unitRevealsInvisibleTo = (unit, username) =>
    (Array.isArray(unit?.state?.statuses) ? unit.state.statuses : []).some((status) =>
        (Number(status?.remainingTurns) || 0) > 0 &&
        status?.sourceUsername === username &&
        Boolean(status?.metadata?.revealInvisibleSkillsToSourceTeam)
    );

const sanitizeBoardForViewer = (board, viewerUsername, { currentTurn = null } = {}) => {
    if (!board || typeof board !== 'object' || !viewerUsername) return null;
    const revealInvisibleSkills = teamRevealsInvisibleSkills(board, viewerUsername);
    const opponentUsername = Object.keys(board).find((username) => username !== viewerUsername) || null;
    const opponentTeamReveals = opponentUsername ? teamRevealsInvisibleSkills(board, opponentUsername) : false;
    return Object.fromEntries(
        Object.entries(board).map(([unitUsername, units]) => [
            unitUsername,
            Array.isArray(units)
                ? units.map((unit) => ({
                      slot: Number.isInteger(unit?.slot) ? unit.slot : null,
                      rosterIndex: Number.isInteger(unit?.rosterIndex) ? unit.rosterIndex : null,
                      alive: unit?.alive !== false,
                      hp: Number.isFinite(Number(unit?.hp)) ? Number(unit.hp) : 0,
                      hpCap: Math.max(1, Number(unit?.hpCap) || battleLogic.DEFAULT_HP),
                      state: sanitizeUnitStateForViewer({
                          unit, unitUsername, viewerUsername,
                          revealInvisibleSkills: revealInvisibleSkills || unitRevealsInvisibleTo(unit, viewerUsername),
                          opponentUsername,
                          opponentRevealsInvisible: opponentTeamReveals ||
                              (opponentUsername ? unitRevealsInvisibleTo(unit, opponentUsername) : false),
                          currentTurn,
                      }),
                  }))
                : [],
        ])
    );
};

const sanitizeChakraPoolsForViewer = (chakraPools, viewerUsername) => {
    if (!chakraPools || typeof chakraPools !== 'object' || !viewerUsername) return null;
    const ownPool =
        chakraPools?.[viewerUsername] && typeof chakraPools[viewerUsername] === 'object'
            ? cloneSerializable(chakraPools[viewerUsername])
            : null;
    return ownPool ? { [viewerUsername]: ownPool } : null;
};

const sanitizeLastChakraGainForViewer = (lastChakraGain, viewerUsername) => {
    if (!lastChakraGain || typeof lastChakraGain !== 'object' || !viewerUsername) return null;
    const ownGain =
        lastChakraGain?.[viewerUsername] && typeof lastChakraGain[viewerUsername] === 'object'
            ? cloneSerializable(lastChakraGain[viewerUsername])
            : null;
    return ownGain ? { [viewerUsername]: ownGain } : null;
};

// Skill indices of the viewer's own living units that have no legal target right now, by the
// server's own targeting rules (invulnerability, use limits, target conditions). The client greys
// these out instead of guessing at targeting itself.
const attachSkillsWithoutTargets = (board, match, username) => {
    if (!board || !Array.isArray(board[username]) || match?.status === 'finished') return board;
    const roster = rosterForMatch(match);
    board[username].forEach((unit, actorSlot) => {
        if (!unit || unit.alive === false || !unit.state) return;
        const character = Number.isInteger(unit.rosterIndex) ? roster[unit.rosterIndex] : null;
        const skillCount = Array.isArray(character?.skills) ? character.skills.length : 0;
        const withoutTargets = [];
        for (let skillIndex = 0; skillIndex < skillCount; skillIndex += 1) {
            try {
                const options = battleLogic.computeTargetOptions({
                    match, actingUsername: username, actorSlot, skillIndex, characters: roster,
                });
                if (!Array.isArray(options?.targets) || options.targets.length === 0) withoutTargets.push(skillIndex);
            } catch (_) {
                // Leave the skill to the client's usual checks if targeting cannot be computed.
            }
        }
        unit.state.skillsWithoutTargets = withoutTargets;
    });
    return board;
};

// What the skill panel shows about each of the viewer's own skills right now, read from the
// engine: the skill currently in the slot, its effective cooldown and target, turns left on
// cooldown, and why it is locked if its requirement is not met. Presentation only.
const attachSkillStates = (board, match, username) => {
    if (!board || !Array.isArray(board[username]) || match?.status === 'finished') return board;
    const roster = rosterForMatch(match);
    board[username].forEach((viewUnit, actorSlot) => {
        const unit = match?.board?.[username]?.[actorSlot];
        if (!viewUnit || !viewUnit.state || !unit || unit.alive === false || !unit.state) return;
        const character = Number.isInteger(unit.rosterIndex) ? roster[unit.rosterIndex] : null;
        const skills = Array.isArray(character?.skills) ? character.skills : [];
        viewUnit.state.skillStates = skills.map((baseSkill, skillIndex) => {
            try {
                const skill = battleLogic.resolveEffectiveSkill({
                    characters: roster, rosterIndex: unit.rosterIndex, skillIndex, actorState: unit.state,
                }) || baseSkill;
                const requirementMet = battleLogic.doesActorSatisfySkillCondition(unit, unit.state, skill);
                const requirement = /(?:^|[.!?]\s+)(Requires [^.]+)\./.exec(String(skill?.skilldescription || ''));
                return {
                    skillId: skill?.id || null,
                    name: skill?.name || '',
                    replaced: Boolean(skill?.id && baseSkill?.id && skill.id !== baseSkill.id),
                    cooldown: Number.isFinite(Number(skill?.cooldown)) ? Number(skill.cooldown) : null,
                    cooldownRemaining: battleLogic.getSkillCooldownRemaining(unit.state, skill?.id),
                    target: skill?.target || null,
                    lockedReason: requirementMet ? null : (requirement ? requirement[1] : 'Requirement not met'),
                };
            } catch (_) {
                return null;
            }
        });
    });
    return board;
};

const buildMatchPayloadForUser = (match, username) => {
    if (!match || !username) return null;
    const playerEntry = Array.isArray(match.players)
        ? match.players.find((player) => player?.username === username) || null
        : null;
    if (!playerEntry) return null;
    const opponentEntry = Array.isArray(match.players)
        ? match.players.find((player) => player?.username !== username) || null
        : null;
    return {
        ok: true,
        matchId: match.matchId || null,
        mode: match.mode || 'quick',
        status: match.status || 'active',
        winner: match.winner || null,
        surrenderedBy: match.surrenderedBy || null,
        endReason: match.endReason || null,
        endedAt: match.endedAt || null,
        player: playerEntry,
        opponent: opponentEntry,
        currentTurn: match.currentTurn || null,
        turnOrder: match.turnOrder || null,
        turnStartedAt: match.turnStartedAt || null,
        turnExpiresAt: match.turnExpiresAt || null,
        turnDurationMs: getTurnDurationMsForUser(match, match?.currentTurn),
        board: attachSkillStates(attachSkillsWithoutTargets(
            sanitizeBoardForViewer(match.board, username, { currentTurn: match.currentTurn || null }),
            match, username), match, username),
        chakraPools: sanitizeChakraPoolsForViewer(match.chakraPools, username),
        lastChakraGain: sanitizeLastChakraGainForViewer(match.economy?.lastChakraGain, username),
        combatEvents: Array.isArray(match.combatEvents) ? match.combatEvents.slice(-15) : [],
        pendingTurn: getPendingTurn(match, username),
        ladderResult: match.ladderResults?.[username] || null,
        missionResult: match.missionResults?.[username] || null,
        masteryResult: match.masteryResults?.[username] || null,
        eliteEncounter: match.eliteEncounter || null,
        towerEncounter: serializeTowerEncounter(match.towerEncounter),
    };
};

// How a Tower battle's end screen reads, decided here so the battle client only renders it.
const describeTowerOutcome = (encounter) => {
    const floor = Number(encounter.floor) || 0;
    const boss = encounter.boss ? towerBoss.defOf(encounter.boss) : null;
    if (encounter.standard) {
        const totalFloors = Number(encounter.totalFloors) || 200;
        if (boss && encounter.final) {
            return {
                winTitle: 'The Tower is conquered',
                winText: boss.victoryText,
                loseTitle: 'Run over',
                loseText: `${boss.name} ended your climb on floor ${floor} of ${totalFloors}.`,
            };
        }
        return {
            winTitle: boss ? 'Region cleared' : encounter.checkpoint === 'mini' ? 'Champion defeated' : `Floor ${floor} cleared`,
            winText: boss ? `${boss.victoryText} Return to the Tower to claim your reward.`
                : `You cleared floor ${floor} of ${totalFloors}. Return to the Tower to claim your reward.`,
            loseTitle: 'Run over',
            loseText: `${encounter.name || 'The enemy'} stopped your climb on floor ${floor} of ${totalFloors}. The run is over.`,
        };
    }
    // Matches from before acts existed only had the one, final boss.
    const final = Boolean(encounter.final) || (boss && boss.bossId === towerBoss.BOSS_ID);
    if (boss && final) {
        return {
            winTitle: boss.act >= 2 ? 'The finals are interrupted' : 'Act I cleared',
            winText: boss.victoryText,
            loseTitle: 'Run over',
            loseText: `${boss.name} ended your climb on floor ${floor}. The run is over.`,
        };
    }
    if (encounter.duel) {
        return {
            winTitle: 'Bout won',
            winText: `You won ${encounter.name}. Return to the Tower to claim your reward.`,
            loseTitle: 'Bout lost',
            loseText: 'Your champion was carried out of the arena. The run continues in the Tower.',
        };
    }
    return {
        winTitle: `Floor ${floor} cleared`,
        winText: `You cleared floor ${floor} of the Tower. Return to claim your reward.`,
        loseTitle: 'Run over',
        loseText: `${encounter.name || 'The enemy'} stopped your climb on floor ${floor}. The run is over.`,
    };
};

// What the battle screen shows about a Tower fight: floor, enemy affixes and the boss's telegraph.
const serializeTowerEncounter = (encounter) => (encounter ? {
    runId: encounter.runId || null,
    kind: encounter.kind || 'battle',
    floor: Number(encounter.floor) || 0,
    totalFloors: Number(encounter.totalFloors) || towerRun.TOTAL_FLOORS,
    name: encounter.name || '',
    duel: Boolean(encounter.duel),
    carries: encounter.carries || null,
    affixes: (encounter.affixes || []).map(towerRun.describeAffix).filter(Boolean),
    outcome: describeTowerOutcome(encounter),
    boss: encounter.boss ? {
        ...towerBoss.describeBossStateForClient(encounter.boss),
        ...towerBoss.describeBossForClient(encounter.boss.bossId, encounter.boss.def || null),
    } : null,
} : null);

const hydrateMatchForBroadcast = async (matchOrMatchId) => {
    const match =
        typeof matchOrMatchId === 'string'
            ? await getMatchActive(matchOrMatchId)
            : matchOrMatchId;
    if (!match) return null;
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydratedBoard = await ensureBoardState(hydratedPending);
    return autoAdvanceTurnIfExpired(hydratedBoard);
};

const broadcastMatchState = async (matchOrMatchId) => {
    const hydrated = await hydrateMatchForBroadcast(matchOrMatchId);
    if (!hydrated || !Array.isArray(hydrated.players) || hydrated.players.length === 0) {
        return null;
    }
    scheduleBattleBotTurn(hydrated);
    const room = getMatchRoom(hydrated.matchId);
    if (!room || room.size === 0) {
        return hydrated;
    }
    room.forEach((ws) => {
        if (!ws || ws.readyState !== WebSocket.OPEN) {
            removeSocketFromRoom(ws);
            return;
        }
        const payload = buildMatchPayloadForUser(hydrated, ws.username);
        if (payload) {
            sendJsonToSocket(ws, { type: 'match_state', payload });
        }
    });
    return hydrated;
};

const sweepExpiredMatches = async () => {
    if (!matchesCollection) return;
    const now = new Date();
    const expiredMatches = await matchesCollection
        .find(
            {
                status: { $ne: 'ended' },
                turnExpiresAt: { $lte: now },
            },
            { projection: { matchId: 1 } }
        )
        .toArray();
    for (const entry of expiredMatches) {
        const matchId = typeof entry?.matchId === 'string' ? entry.matchId : '';
        if (!matchId) continue;
        await broadcastMatchState(matchId);
    }
};

const { attachWebSocketSupport } = require('./sockets/battleSocket.js')({
    wsServer,
    parseCookieHeader,
    SESSION_COOKIE_NAME,
    getSessionUserFromToken,
    isAllowedWebSocketOrigin: (origin, host) => {
        // Browsers always send Origin; only our own pages (or configured origins) may open a battle socket.
        if (!origin) return false;
        try {
            const parsed = new URL(origin);
            return parsed.host === host || allowedOrigins.includes(parsed.origin);
        } catch (error) {
            return false;
        }
    },
    get matchesCollection() { return matchesCollection; },
    getMatchRoom,
    wsConnections,
    removeSocketFromRoom,
    hydrateMatchForBroadcast,
    buildMatchPayloadForUser,
    sendJsonToSocket,
    battleLogic,
    getCharactersData: (match) => rosterForMatch(match)
});

// In-memory matchmaking queues (demo)
// What an online player is doing, for the ACP online list: in a battle, searching, or null.
const QUEUE_MODE_LABELS = { quick: 'quick', ladder: 'ladder', private: 'private', war: 'clan war' };
const describePlayerActivity = (username) => {
    const name = String(username || '');
    const assignment = userToMatch.get(name);
    const match = assignment ? activeMatchesMap.get(assignment.matchId) : null;
    if (match && match.status !== 'ended') {
        const opponent = (Array.isArray(match.players) ? match.players : []).find((player) => player?.username !== name);
        const opponentName = opponent ? getPlayerDisplayName(opponent) : '';
        const modeLabel = match.mode === 'tower' ? 'Tower battle' : `${(QUEUE_MODE_LABELS[match.mode] || match.mode || 'quick').replace(/^./, (c) => c.toUpperCase())} battle`;
        return { kind: 'battle', label: modeLabel, detail: opponentName ? `vs ${opponentName}` : '' };
    }
    const queued = [['ladder', ladderQueue], ['quick', quickQueue], ['private', privateQueue]]
        .find(([, queue]) => queue.some((entry) => entry?.username === name));
    if (queued) {
        const entry = queued[1].find((item) => item?.username === name);
        const mode = entry?.mode || queued[0];
        return { kind: 'searching', label: `Searching for a ${QUEUE_MODE_LABELS[mode] || mode} battle`, detail: '' };
    }
    return null;
};

let quickQueue = [];
let ladderQueue = [];
let privateQueue = [];
const quickMatches = new Map(); // matchId -> { players, createdAt }
const userToMatch = new Map(); // username -> { matchId, opponent }
const battleBotQueueTimers = new Map();

const chakraTypes = ['taijutsu', 'ninjutsu', 'bloodline', 'genjutsu'];

const createEmptyChakraPool = () => ({
    taijutsu: 0,
    ninjutsu: 0,
    bloodline: 0,
    genjutsu: 0,
});

const createEmptyChakraCost = () => ({
    taijutsu: 0,
    ninjutsu: 0,
    bloodline: 0,
    genjutsu: 0,
});

const getTotalChakra = (pool = {}) =>
    chakraTypes.reduce((sum, type) => sum + (Number(pool[type]) || 0), 0);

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

const createGameBotUsername = (seed = '') =>
    `${GAME_BOT_USERNAME_PREFIX}${String(seed || Date.now()).replace(/[^a-z0-9_-]+/gi, '').toLowerCase()}`;

const getQueueForMode = (mode = 'quick') => {
    if (mode === 'ladder') return ladderQueue;
    if (mode === 'private') return privateQueue;
    return quickQueue;
};

const setQueueForMode = (mode = 'quick', nextQueue = []) => {
    if (mode === 'ladder') {
        ladderQueue = nextQueue;
        return;
    }
    if (mode === 'private') {
        privateQueue = nextQueue;
        return;
    }
    quickQueue = nextQueue;
};

const findQueuedEntry = (username, mode = null) => {
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const queues = mode ? [mode] : ['quick', 'ladder', 'private'];
    for (const queueMode of queues) {
        const queue = getQueueForMode(queueMode);
        const entry = queue.find(
            (item) =>
                typeof item?.username === 'string' &&
                item.username.trim().toLowerCase() === normalizedUsername
        );
        if (entry) {
            return { mode: queueMode, entry };
        }
    }
    return null;
};

const removeQueuedEntry = (username, mode = null) => {
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const queues = mode ? [mode] : ['quick', 'ladder', 'private'];
    queues.forEach((queueMode) => {
        setQueueForMode(
            queueMode,
            getQueueForMode(queueMode).filter(
                (entry) =>
                    typeof entry?.username !== 'string' ||
                    entry.username.trim().toLowerCase() !== normalizedUsername
            )
        );
    });
    clearScheduledBattleBotQueueCheck(username);
};

const getCharacterSpecificChakraProfile = (character = {}) => {
    const specificCounts = createEmptyChakraCost();
    let randomCount = 0;
    const skills = Array.isArray(character?.skills) ? character.skills : [];
    skills.forEach((skill) => {
        const costs = Array.isArray(skill?.energy) ? skill.energy : [];
        costs.forEach((entry) => {
            const normalized = typeof entry === 'string' ? entry.trim().toLowerCase() : '';
            if (normalized === 'random') {
                randomCount += 1;
                return;
            }
            if (Object.prototype.hasOwnProperty.call(specificCounts, normalized)) {
                specificCounts[normalized] += 1;
            }
        });
    });
    const dominantType = chakraTypes.reduce((best, type) => {
        if ((specificCounts[type] || 0) > (specificCounts[best] || 0)) {
            return type;
        }
        return best;
    }, chakraTypes[0]);
    const specificTotal = chakraTypes.reduce((sum, type) => sum + (specificCounts[type] || 0), 0);
    const diversity = chakraTypes.filter((type) => (specificCounts[type] || 0) > 0).length;
    return {
        specificCounts,
        dominantType: specificTotal > 0 ? dominantType : '',
        specificTotal,
        diversity,
        randomCount,
    };
};

const shuffleList = (items = []) => {
    const next = Array.isArray(items) ? items.slice() : [];
    for (let index = next.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        const temp = next[index];
        next[index] = next[swapIndex];
        next[swapIndex] = temp;
    }
    return next;
};

const buildBattleBotTeam = (hiddenIds = new Set()) => {
    const candidates = shuffleList(
        (Array.isArray(charactersData) ? charactersData : [])
            .map((character, rosterIndex) => ({
                rosterIndex,
                character,
                profile: getCharacterSpecificChakraProfile(character),
            }))
            .filter(
                (entry) =>
                    entry.character &&
                    !isRetiredCharacter(entry.character) &&
                    typeof entry.character.characterId === 'string' &&
                    !hiddenIds.has(entry.character.characterId) &&
                    Array.isArray(entry.character.skills) &&
                    entry.character.skills.length > 0
            )
    );
    const selected = [];
    const usedDominantTypes = new Set();

    candidates.forEach((entry) => {
        if (selected.length >= 3) return;
        const dominantType = entry.profile.dominantType;
        if (!dominantType || usedDominantTypes.has(dominantType)) {
            return;
        }
        selected.push(entry);
        usedDominantTypes.add(dominantType);
    });

    const fallbackPool = candidates
        .filter((entry) => !selected.some((picked) => picked.rosterIndex === entry.rosterIndex))
        .sort((left, right) => {
            const leftScore = left.profile.diversity * 10 + left.profile.randomCount + left.profile.specificTotal;
            const rightScore =
                right.profile.diversity * 10 + right.profile.randomCount + right.profile.specificTotal;
            return rightScore - leftScore;
        });
    while (selected.length < 3 && fallbackPool.length > 0) {
        selected.push(fallbackPool.shift());
    }

    return selected.slice(0, 3).map((entry) => entry.rosterIndex);
};

const makeEmptyPendingTurn = () => ({
    queuedByActorSlot: {},
    queueOrder: [],
    unresolvedRandom: 0,
    randomAssignments: createEmptyChakraCost(),
    chakraExchanges: [],
    turnStartChoice: null,
});

const clonePendingTurn = (pending = {}) => ({
    queuedByActorSlot:
        pending && typeof pending.queuedByActorSlot === 'object' ? { ...pending.queuedByActorSlot } : {},
    queueOrder: Array.isArray(pending?.queueOrder)
        ? pending.queueOrder
              .map((slot) => Number.parseInt(slot, 10))
              .filter((slot) => Number.isInteger(slot) && slot >= 0)
        : [],
    unresolvedRandom: Number.isInteger(pending?.unresolvedRandom) ? pending.unresolvedRandom : 0,
    randomAssignments: {
        ...createEmptyChakraCost(),
        ...(pending && typeof pending.randomAssignments === 'object' ? pending.randomAssignments : {}),
    },
    chakraExchanges: Array.isArray(pending?.chakraExchanges)
        ? pending.chakraExchanges
              .map((exchange) => ({
                  gainType:
                      typeof exchange?.gainType === 'string'
                          ? exchange.gainType.trim().toLowerCase()
                          : '',
                  spendAssignments: {
                      ...createEmptyChakraCost(),
                      ...(exchange?.spendAssignments && typeof exchange.spendAssignments === 'object'
                          ? exchange.spendAssignments
                          : {}),
                  },
              }))
              .filter((exchange) => chakraTypes.includes(exchange.gainType))
        : [],
    turnStartChoice:
        pending?.turnStartChoice && typeof pending.turnStartChoice === 'object'
            ? {
                  actorSlot: Number.isInteger(pending.turnStartChoice.actorSlot)
                      ? pending.turnStartChoice.actorSlot
                      : null,
                  sourceSkillId:
                      typeof pending.turnStartChoice.sourceSkillId === 'string'
                          ? pending.turnStartChoice.sourceSkillId
                          : null,
                  sourceUsername:
                      typeof pending.turnStartChoice.sourceUsername === 'string'
                          ? pending.turnStartChoice.sourceUsername
                          : null,
                  sourceSlot: Number.isInteger(pending.turnStartChoice.sourceSlot)
                      ? pending.turnStartChoice.sourceSlot
                      : null,
                  sourceStatusId:
                      typeof pending.turnStartChoice.sourceStatusId === 'string'
                          ? pending.turnStartChoice.sourceStatusId
                          : null,
                  promptText:
                      typeof pending.turnStartChoice.promptText === 'string'
                          ? pending.turnStartChoice.promptText
                          : '',
                  options: Array.isArray(pending.turnStartChoice.options)
                      ? pending.turnStartChoice.options
                            .map((option) => {
                                if (!option || typeof option !== 'object') return null;
                                const key =
                                    typeof option.key === 'string' ? option.key.trim().toLowerCase() : '';
                                const label =
                                    typeof option.label === 'string' ? option.label.trim() : '';
                                if (!key || !label) return null;
                                return {
                                    key,
                                    label,
                                    targetStrategy:
                                        typeof option.targetStrategy === 'string'
                                            ? option.targetStrategy.trim().toLowerCase()
                                            : '',
                                    effect:
                                        option.effect && typeof option.effect === 'object'
                                            ? { ...option.effect }
                                            : null,
                                };
                            })
                            .filter(Boolean)
                      : [],
                  maxUses: Number.isInteger(pending.turnStartChoice.maxUses)
                      ? pending.turnStartChoice.maxUses
                      : 0,
                  usesUsed: Number.isInteger(pending.turnStartChoice.usesUsed)
                      ? pending.turnStartChoice.usesUsed
                      : 0,
              }
            : null,
});

const clampPendingTurnRandom = (pendingTurn, pool) => {
    const next = clonePendingTurn(pendingTurn);
    const queuedKeys = new Set(Object.keys(next.queuedByActorSlot || {}));
    const normalizedOrder = [];
    next.queueOrder.forEach((slot) => {
        const key = String(slot);
        if (!queuedKeys.has(key)) return;
        if (normalizedOrder.includes(slot)) return;
        normalizedOrder.push(slot);
    });
    Object.keys(next.queuedByActorSlot || {}).forEach((slotKey) => {
        const slot = Number.parseInt(slotKey, 10);
        if (!Number.isInteger(slot)) return;
        if (!normalizedOrder.includes(slot)) {
            normalizedOrder.push(slot);
        }
    });
    next.queueOrder = normalizedOrder;
    chakraTypes.forEach((type) => {
        next.randomAssignments[type] = Math.max(0, Number(next.randomAssignments[type]) || 0);
    });
    const queued = next.queuedByActorSlot && typeof next.queuedByActorSlot === 'object'
        ? Object.values(next.queuedByActorSlot)
        : [];
    const requiredFromQueue = queued.reduce((sum, item) => sum + (Number(item?.requiredRandom) || 0), 0);
    let assigned = getTotalChakra(next.randomAssignments);
    let overAssigned = Math.max(0, assigned - requiredFromQueue);
    if (overAssigned > 0) {
        chakraTypes.forEach((type) => {
            if (overAssigned <= 0) return;
            const used = Math.min(next.randomAssignments[type], overAssigned);
            if (used <= 0) return;
            next.randomAssignments[type] -= used;
            if (pool && Object.prototype.hasOwnProperty.call(pool, type)) {
                pool[type] = (Number(pool[type]) || 0) + used;
            }
            overAssigned -= used;
        });
        assigned = getTotalChakra(next.randomAssignments);
    }
    next.unresolvedRandom = Math.max(0, requiredFromQueue - assigned);
    return next;
};

const pickInitialTurn = (players = []) => {
    const uniquePlayers = Array.from(new Set(players.filter(Boolean)));
    for (let i = uniquePlayers.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [uniquePlayers[i], uniquePlayers[j]] = [uniquePlayers[j], uniquePlayers[i]];
    }
    const turnOrder = uniquePlayers.slice(0, 2);
    return { turnOrder, currentTurn: turnOrder[0] || null };
};

const generateRandomChakra = (count = 0, currentPool = null) => {
    const gains = [];
    const workingPool = {
        ...createEmptyChakraPool(),
        ...(currentPool && typeof currentPool === 'object' ? currentPool : {}),
    };
    for (let i = 0; i < count; i += 1) {
        const lowestCount = Math.min(...chakraTypes.map((type) => Math.max(0, Number(workingPool[type]) || 0)));
        const candidates = chakraTypes.filter((type) => Math.max(0, Number(workingPool[type]) || 0) === lowestCount);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] || chakraTypes[0];
        workingPool[pick] = (Number(workingPool[pick]) || 0) + 1;
        gains.push(pick);
    }
    return gains;
};

const applyChakraGain = (pool, gains = []) => {
    const updated = { ...pool };
    gains.forEach((type) => {
        if (updated[type] !== undefined) {
            updated[type] += 1;
        }
    });
    return updated;
};

const grantOpeningCharacterPassiveChakra = (match) => {
    if (!match?.board || !match?.chakraPools || !match?.economy) return;
    match.economy.lastChakraGain = match.economy.lastChakraGain || {};
    for (const username of Object.keys(match.chakraPools)) {
        const count = battleLogic.getLivingTeamPassiveChakraCount(
            match, rosterForMatch(match), username, 'teamRandomChakraAtMatchStart'
        );
        if (count <= 0) continue;
        const gains = generateRandomChakra(count, match.chakraPools[username]);
        match.chakraPools[username] = applyChakraGain(match.chakraPools[username], gains);
        match.economy.lastChakraGain[username] = [
            ...(match.economy.lastChakraGain[username] || []), ...gains,
        ];
    }
};

const getTurnDurationMsForUser = (match, username) => {
    if (!match || !username) return TURN_DURATION_MS;
    const collectTeamMetadataSum = (targetUsername, metadataKey) => {
        if (!targetUsername || !metadataKey) return 0;
        const units = Array.isArray(match.board?.[targetUsername]) ? match.board[targetUsername] : [];
        return units.reduce((teamTotal, unit, slot) => {
            if (!unit || unit.alive === false) return teamTotal;
            const state = battleLogic.getUnitState(match, targetUsername, slot);
            const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
            const unitTotal = statuses.reduce((statusTotal, status) => {
                const remaining = Number(status?.remainingTurns) || 0;
                if (remaining <= 0) return statusTotal;
                return statusTotal + (Number(status?.metadata?.[metadataKey]) || 0);
            }, 0);
            return teamTotal + unitTotal;
        }, 0);
    };

    const opponentUsername =
        (Array.isArray(match.players) ? match.players : []).find((player) => player?.username && player.username !== username)
            ?.username || null;
    const bonusMs = collectTeamMetadataSum(username, 'ownTurnDurationBonusMs');
    const penaltyMs = opponentUsername ? collectTeamMetadataSum(opponentUsername, 'enemyTurnDurationPenaltyMs') : 0;
    return Math.max(10000, TURN_DURATION_MS + bonusMs - penaltyMs);
};

const initializeEconomyState = (players, currentTurn) => {
    const chakraPools = {};
    const economy = {
        turnCounts: {},
        startGranted: {},
        lastChakraGain: {},
    };

    players.forEach((username) => {
        chakraPools[username] = createEmptyChakraPool();
        economy.turnCounts[username] = 0;
        economy.startGranted[username] = false;
        economy.lastChakraGain[username] = [];
    });

    if (currentTurn && chakraPools[currentTurn]) {
        const gains = generateRandomChakra(1, chakraPools[currentTurn]);
        chakraPools[currentTurn] = applyChakraGain(chakraPools[currentTurn], gains);
        economy.startGranted[currentTurn] = true;
        economy.lastChakraGain[currentTurn] = gains;
    }

    return {
        chakraPools,
        economy,
        turnExpiresAt: new Date(Date.now() + getTurnDurationMsForUser({ players, board: {} }, currentTurn)),
    };
};

const buildMatch = (players, aliveLookup = {}, options = {}) => {
    const { turnOrder, currentTurn } = pickInitialTurn(players);
    const matchId = options.matchId || `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const matchStartsAt = new Date(Date.now() + MATCH_FOUND_HOLD_MS);
    const { chakraPools, economy, turnExpiresAt } = initializeEconomyState(
        players,
        currentTurn
    );
    const delayedTurnExpiry = turnExpiresAt
        ? new Date(new Date(turnExpiresAt).getTime() + MATCH_FOUND_HOLD_MS)
        : matchStartsAt;
    const turnStartedAt = matchStartsAt;
    quickMatches.set(matchId, {
        players,
        createdAt: new Date(),
        matchStartsAt,
        turnOrder,
        currentTurn,
        turnStartedAt,
        chakraPools,
        economy,
        pendingTurns: Object.fromEntries(players.map((username) => [username, makeEmptyPendingTurn()])),
        turnExpiresAt: delayedTurnExpiry,
    });
    players.forEach((p) => {
        const opponent = players.find((x) => x !== p) || null;
        if (!isGameBotUsername(p)) {
            userToMatch.set(p, {
                matchId,
                opponent: isGameBotUsername(opponent)
                    ? options.displayNames?.[opponent] || GAME_BOT_DISPLAY_NAME
                    : opponent,
            });
        }
    });
    return {
        matchId,
        matchStartsAt,
        turnOrder,
        currentTurn,
        turnStartedAt,
        chakraPools,
        economy,
        pendingTurns: Object.fromEntries(players.map((username) => [username, makeEmptyPendingTurn()])),
        turnExpiresAt: delayedTurnExpiry,
    };
};

const enqueuePlayer = (entry) => {
    clearScheduledBattleBotQueueCheck(entry.username);
    quickQueue = quickQueue.filter((u) => u.username !== entry.username);
    ladderQueue = ladderQueue.filter((u) => u.username !== entry.username);
    privateQueue = privateQueue.filter((u) => u.username !== entry.username);
    if (entry.mode === 'private' || entry.mode === 'war') {
        privateQueue.push(entry);
        return;
    }
    if (entry.mode === 'ladder') {
        ladderQueue.push(entry);
        return;
    }
    quickQueue.push(entry);
};

// Members never meet a character hidden from players: a team with one (an admin testing in a
// quick battle) is only paired with staff. Everyone else waits for another opponent or a bot.
const canQueueEntriesMeet = (a = {}, b = {}) =>
    (!a.fieldsHiddenCharacter || Boolean(b.isStaff)) && (!b.fieldsHiddenCharacter || Boolean(a.isStaff));

const dequeueOpponent = (username, mode = 'quick', joiner = {}) => {
    const queue = mode === 'ladder' ? ladderQueue : quickQueue;
    const opponent = queue.find((u) => u.username !== username && canQueueEntriesMeet(joiner, u));
    if (!opponent) return null;
    if (mode === 'ladder') {
        ladderQueue = ladderQueue.filter((u) => u.username !== opponent.username);
    } else {
        quickQueue = quickQueue.filter((u) => u.username !== opponent.username);
    }
    clearScheduledBattleBotQueueCheck(opponent.username);
    return opponent;
};

const getRandomBattleBotLevel = () => Math.max(1, Math.min(LADDER_MAX_LEVEL, 1 + Math.floor(Math.random() * LADDER_MAX_LEVEL)));

const buildBattleBotLadderPresentation = (level = 1) => {
    const normalizedLevel = Math.max(1, Math.min(LADDER_MAX_LEVEL, Number(level) || 1));
    const rankInfo = getRankInfoForLevel(normalizedLevel);
    return {
        level: normalizedLevel,
        rank: rankInfo.rank,
        rankHatUrl: rankInfo.hatUrl,
        experiencePoints: getCumulativeExperienceForLevel(normalizedLevel),
        experienceIntoLevel: 0,
        experienceForNextLevel: getExperienceRequiredForNextLevel(normalizedLevel),
        experienceToNextLevel: getExperienceRequiredForNextLevel(normalizedLevel),
        ladderRank: null,
        wins: 0,
        losses: 0,
        streak: 0,
        highestStreak: 0,
        highestLevel: normalizedLevel,
        famePoints: 0,
        isHokage: false,
    };
};

const createBattleBotPlayer = ({ matchId, team, ladderLevel = 1, displayName = GAME_BOT_DISPLAY_NAME, persona = null }) => {
    const level = Math.max(1, Number(persona?.level || ladderLevel) || 1);
    const name = persona?.displayName || displayName || GAME_BOT_DISPLAY_NAME;
    const ladder = buildBattleBotLadderPresentation(level);
    if (persona) {
        const intoLevel = ladder.experienceForNextLevel
            ? Math.floor(ladder.experienceForNextLevel * Math.max(0, Math.min(0.99, Number(persona.experienceProgress) || 0)))
            : 0;
        Object.assign(ladder, {
            experiencePoints: ladder.experiencePoints + intoLevel,
            experienceIntoLevel: intoLevel,
            experienceToNextLevel: Math.max(0, ladder.experienceForNextLevel - intoLevel),
            ladderRank: Number.isInteger(persona.ladderRank) && persona.ladderRank > 0 ? persona.ladderRank : null,
            wins: Math.max(0, Number(persona.wins) || 0),
            losses: Math.max(0, Number(persona.losses) || 0),
            streak: Math.max(0, Number(persona.streak) || 0),
            highestStreak: Math.max(0, Number(persona.highestStreak) || 0),
        });
    }
    return {
        username: createGameBotUsername(matchId),
        displayName: name,
        ...(persona ? { displayNameLower: name.toLowerCase() } : {}),
        isBot: true,
        team,
        aliveCount: Array.isArray(team) ? team.length : 3,
        ladderLevel: level,
        profile: {
            ...(persona
                ? {
                      avatarUrl: persona.avatarUrl || DEFAULT_PROFILE_AVATAR,
                      equippedBorder: persona.equippedBorder || '',
                      equippedTitle: persona.equippedTitle || '',
                      createdAt: persona.createdAt || null,
                  }
                : {}),
            ladder,
        },
    };
};

// Builds a fake-player identity for a matchmaking bot. The name must not belong
// to a real account, and the ladder rank is placed among real players at that level.
const createBattleBotPersona = async (playerProfile = null) => {
    const persona = buildBattleBotPersona({
        playerLevel: Number(playerProfile?.ladder?.level) || 1,
        maxLevel: LADDER_MAX_LEVEL,
        catalog: cosmeticsService?.getCatalogSync?.() || {},
    });
    if (!usersCollection) return persona;
    try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
            const taken = await usersCollection.findOne(
                { usernameLower: persona.displayName.toLowerCase() },
                { projection: { _id: 1 } }
            );
            if (!taken) break;
            persona.displayName = generatePersonaName();
        }
        const [above, sameLevel] = await Promise.all([
            usersCollection.countDocuments({ 'profile.ladder.level': { $gt: persona.level } }),
            usersCollection.countDocuments({ 'profile.ladder.level': persona.level }),
        ]);
        persona.ladderRank = above + 1 + Math.floor(Math.random() * (sameLevel + 1));
    } catch (error) {
        console.error('Battle bot persona lookup failed:', error);
    }
    return persona;
};

// Lets a bot's fake name open a profile like any other player's, built from the
// most recent match that bot played.
const findBattleBotPublicProfile = async (requestedName) => {
    const nameLower = typeof requestedName === 'string' ? requestedName.trim().toLowerCase() : '';
    if (!nameLower || !matchesCollection) return null;
    const match = await matchesCollection.findOne(
        { players: { $elemMatch: { isBot: true, displayNameLower: nameLower } } },
        { sort: { createdAt: -1 }, projection: { players: 1, mode: 1, status: 1, winner: 1, createdAt: 1, endedAt: 1 } }
    );
    const bot = (match?.players || []).find((player) => player?.isBot && player.displayNameLower === nameLower);
    if (!bot) return null;
    const human = (match.players || []).find((player) => player && !player.isBot);
    const botProfile = bot.profile || {};
    const ladder = { ...(botProfile.ladder || {}) };
    const ended = match.status === 'ended';
    const playedAt = ended ? match.endedAt || match.createdAt : null;
    const recentGame = ended && human?.username && match.winner
        ? [{ playedAt, opponentUsername: human.username, winnerUsername: match.winner === bot.username ? bot.displayName : human.username }]
        : [];
    if (ended && match.winner) {
        if (match.winner === bot.username) {
            ladder.wins = (Number(ladder.wins) || 0) + 1;
            ladder.streak = (Number(ladder.streak) || 0) + 1;
            ladder.highestStreak = Math.max(Number(ladder.highestStreak) || 0, ladder.streak);
        } else {
            ladder.losses = (Number(ladder.losses) || 0) + 1;
            ladder.streak = 0;
        }
    }
    const createdAt = botProfile.createdAt || match.createdAt;
    const profile = {
        ...buildDefaultUserProfile({ createdAt }),
        avatarUrl: botProfile.avatarUrl || DEFAULT_PROFILE_AVATAR,
        equippedBorder: botProfile.equippedBorder || '',
        equippedTitle: botProfile.equippedTitle || '',
        ladder,
        activity: { lastOnlineAt: ended ? playedAt : new Date(), currentPage: ended ? '' : 'Naruto Arena > In Game' },
        recentLadderGames: match.mode === 'ladder' ? recentGame : [],
        recentQuickGames: match.mode === 'quick' ? recentGame : [],
    };
    return serializePublicUserProfile({ username: bot.displayName, role: 'player', createdAt, profile });
};

const resolveRosterIndicesForCharacterIds = (characterIds = []) =>
    (Array.isArray(characterIds) ? characterIds : [])
        .map((characterId) => {
            const normalizedId = normalizeCharacterId(characterId);
            return (Array.isArray(charactersData) ? charactersData : []).findIndex(
                (character) => normalizeCharacterId(character?.characterId) === normalizedId
            );
        })
        .filter((rosterIndex) => rosterIndex >= 0);

// The boss fights at the player's own level, so its doubled EXP is exactly twice
// an even ladder win. Its avatar is its lead character.
const createEliteBossPlayer = ({ matchId, playerProfile, hiddenIds }) => {
    const botTeam = buildBattleBotTeam(hiddenIds);
    const level = Math.max(1, Math.min(LADDER_MAX_LEVEL, Number(playerProfile?.ladder?.level) || 1));
    const bossName = ELITE_BOSS_NAMES[Math.floor(Math.random() * ELITE_BOSS_NAMES.length)];
    const leadFace = charactersData?.[botTeam[0]]?.facePicture || '';
    const botPlayer = createBattleBotPlayer({ matchId, team: botTeam, ladderLevel: level, displayName: bossName });
    botPlayer.isEliteBoss = true;
    botPlayer.profile = {
        ...botPlayer.profile,
        avatarUrl: leadFace || DEFAULT_PROFILE_AVATAR,
        equippedTitle: 'Elite',
        equippedBorder: '',
    };
    return botPlayer;
};

// Raises each boss unit's maximum and current HP. Everything else follows the normal rules.
const applyEliteBossVitality = (board, botUsername) => {
    (Array.isArray(board?.[botUsername]) ? board[botUsername] : []).forEach((unit) => {
        if (!unit) return;
        const baseCap = Math.max(1, Number(unit.hpCap) || battleLogic.DEFAULT_HP || 100);
        unit.hpCap = Math.round(baseCap * ELITE_ENCOUNTER_HP_MULTIPLIER);
        unit.hp = unit.hpCap;
    });
};

const buildBattleBotMatch = async ({ username, team, mode, playerProfile, elite = rollEliteEncounter(mode) }) => {
    const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const hiddenIds = await getPlayerHiddenCharacterIds();
    let botPlayer;
    if (elite) {
        botPlayer = createEliteBossPlayer({ matchId, playerProfile, hiddenIds });
    } else {
        const persona = await createBattleBotPersona(playerProfile);
        botPlayer = createBattleBotPlayer({
            matchId,
            team: buildBattleBotTeam(hiddenIds),
            ladderLevel: persona?.level || getRandomBattleBotLevel(),
            persona,
        });
    }
    const aliveLookup = {
        [username]: Array.isArray(team) ? team.length : 3,
        [botPlayer.username]: Array.isArray(botPlayer.team) ? botPlayer.team.length : 3,
    };
    const built = buildMatch([username, botPlayer.username], aliveLookup, {
        matchId,
        displayNames: { [botPlayer.username]: botPlayer.displayName },
    });
    const playerDocs = [
        {
            username,
            team,
            aliveCount: aliveLookup[username],
        },
        botPlayer,
    ];
    const board = battleLogic.buildInitialBoard(playerDocs, charactersData);
    if (elite) applyEliteBossVitality(board, botPlayer.username);
    const matchDocument = {
        matchId: built.matchId,
        mode,
        status: 'active',
        createdAt: new Date(),
        matchStartsAt: built.matchStartsAt,
        chakraPools: built.chakraPools,
        economy: built.economy,
        pendingTurns: built.pendingTurns,
        currentTurn: built.currentTurn,
        turnStartedAt: built.turnStartedAt,
        turnOrder: built.turnOrder,
        turnExpiresAt: built.turnExpiresAt,
        board,
        players: playerDocs,
        botMatch: {
            enabled: true,
            displayName: botPlayer.displayName,
            ...(elite ? { elite: true } : {}),
        },
        ...(elite
            ? {
                  eliteEncounter: {
                      bossName: botPlayer.displayName,
                      rewardMultiplier: ELITE_ENCOUNTER_REWARD_MULTIPLIER,
                      bounty: resolveEliteBounty(botPlayer.ladderLevel),
                      hpCap: board[botPlayer.username]?.[0]?.hpCap || null,
                  },
              }
            : {}),
    };
    await insertMatchActive(matchDocument);
    return matchDocument;
};

const buildTrainingDummyMatch = async ({ username, team }) => {
    if (!Array.isArray(team) || team.length !== 3 ||
        team.some((rosterIndex) => !Number.isInteger(rosterIndex) || !charactersData[rosterIndex])) {
        throw new Error('A valid three-character team is required for training.');
    }
    const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const dummyTeam = buildBattleBotTeam(await getPlayerHiddenCharacterIds());
    if (dummyTeam.length !== 3) {
        throw new Error('Training dummy team could not be created.');
    }
    const botPlayer = createBattleBotPlayer({
        matchId,
        team: dummyTeam,
        ladderLevel: 1,
        displayName: TRAINING_DUMMY_DISPLAY_NAME,
    });
    const aliveLookup = {
        [username]: Array.isArray(team) ? team.length : 3,
        [botPlayer.username]: Array.isArray(botPlayer.team) ? botPlayer.team.length : 3,
    };
    const playerDocs = [
        {
            username,
            team,
            aliveCount: aliveLookup[username],
        },
        botPlayer,
    ];
    const board = battleLogic.buildInitialBoard(playerDocs, charactersData);
    if (board[username]?.length !== 3 || board[botPlayer.username]?.length !== 3) {
        throw new Error('Training match could not initialize both teams.');
    }
    const built = buildMatch([username, botPlayer.username], aliveLookup, { matchId });

    if (built.currentTurn !== username) {
        built.turnOrder = [username, botPlayer.username];
        built.currentTurn = username;
        const initialized = initializeEconomyState(built.turnOrder, username);
        built.chakraPools = initialized.chakraPools;
        built.economy = initialized.economy;
        built.turnExpiresAt = initialized.turnExpiresAt
            ? new Date(new Date(initialized.turnExpiresAt).getTime() + MATCH_FOUND_HOLD_MS)
            : built.matchStartsAt;
    }

    const matchDocument = {
        matchId: built.matchId,
        mode: 'training',
        status: 'active',
        createdAt: new Date(),
        matchStartsAt: built.matchStartsAt,
        chakraPools: built.chakraPools,
        economy: built.economy,
        pendingTurns: built.pendingTurns,
        currentTurn: built.currentTurn,
        turnStartedAt: built.turnStartedAt,
        turnOrder: built.turnOrder,
        turnExpiresAt: built.turnExpiresAt,
        board,
        players: playerDocs,
        botMatch: {
            enabled: true,
            passive: true,
            displayName: TRAINING_DUMMY_DISPLAY_NAME,
        },
        trainingMatch: {
            adminOnly: true,
            passiveDummy: true,
        },
    };
    quickMatches.set(matchDocument.matchId, {
        players: built.turnOrder,
        createdAt: matchDocument.createdAt,
        matchStartsAt: matchDocument.matchStartsAt,
        turnOrder: matchDocument.turnOrder,
        currentTurn: matchDocument.currentTurn,
        turnStartedAt: matchDocument.turnStartedAt,
        chakraPools: matchDocument.chakraPools,
        economy: matchDocument.economy,
        pendingTurns: matchDocument.pendingTurns,
        turnExpiresAt: matchDocument.turnExpiresAt,
    });
    await insertMatchActive(matchDocument);
    userToMatch.set(username, { matchId: matchDocument.matchId, opponent: TRAINING_DUMMY_DISPLAY_NAME });
    return matchDocument;
};

// ---------------------------------------------------------------- Tower matches
const TOWER_KIND_TITLES = { battle: 'Tower', elite: 'Elite', boss: 'Boss', duel: 'Duel' };

const resolveTowerRosterIndex = (characterId) =>
    (Array.isArray(charactersData) ? charactersData : []).findIndex((character) => character?.characterId === characterId);

const isTowerMatch = (match) => match?.mode === 'tower' && Boolean(match?.towerEncounter);
const isTowerBossMatch = (match) => isTowerMatch(match) && Boolean(match.towerEncounter.boss);
const isTowerEliteMatch = (match) => isTowerMatch(match) && match.towerEncounter.kind !== 'battle';
const getTowerPlayerUsername = (match) =>
    (Array.isArray(match?.players) ? match.players.find((player) => player && !player.isBot)?.username : null) || null;

const applyTowerStatus = (unit, status, sourceUsername, sourceSlot) => {
    if (!unit || !status) return;
    battleLogic.applyStatus({
        targetState: unit.state,
        statusId: status.statusId,
        duration: status.duration,
        sourceSkillId: null,
        sourceUsername,
        sourceSlot,
        metadata: { ...status.metadata },
    });
};

// Puts a ninja's carried self-stacks back on its unit exactly as they ended the last
// battle. Passive counters are written onto the freshly built passive status; other
// stack statuses are restored whole (not re-applied, which would add another stack).
const restoreTowerCarriedStatuses = (unit, carried, username, slot) => {
    if (!unit?.state || !Array.isArray(unit.state.statuses) || !Array.isArray(carried)) return;
    carried.forEach((entry) => {
        if (!entry?.id) return;
        const existing = unit.state.statuses.find((status) => status?.id === entry.id);
        if (entry.passive) {
            if (existing?.metadata) Object.assign(existing.metadata, JSON.parse(JSON.stringify(entry.metadata || {})));
            return;
        }
        const restored = {
            id: entry.id,
            remainingTurns: entry.remainingTurns,
            sourceSkillId: entry.sourceSkillId || null,
            sourceUsername: username,
            sourceSlot: slot,
            metadata: JSON.parse(JSON.stringify(entry.metadata || {})),
            fresh: false,
            ...(entry.stacks ? { stacks: entry.stacks } : {}),
        };
        if (existing) Object.assign(existing, restored);
        else unit.state.statuses.push(restored);
    });
};

// A unit that takes no part in a Tower battle: a ninja dead for the run, a ninja watching a
// duel from the stands, or an empty enemy slot in a smaller squad.
const removeTowerUnitFromBattle = (unit) => {
    unit.hp = 0;
    unit.alive = false;
    if (unit.state) unit.state.statuses = [];
};

// Carries the run into the board: each ninja's health and scrolls, and the enemy's scaling.
const applyTowerSetupToBoard = ({ board, username, botUsername, setup }) => {
    (board[username] || []).forEach((unit, slot) => {
        const member = setup.team[slot];
        if (!unit || !member) return;
        unit.hpCap = Math.max(1, (Number(unit.hpCap) || battleLogic.DEFAULT_HP || 100) + (member.maxHp - towerRun.BASE_MAX_HP));
        if (member.dead || member.benched) {
            // A ninja who has died twice in this run starts the battle already dead, and a
            // duel's spectators sit it out.
            removeTowerUnitFromBattle(unit);
            return;
        }
        unit.hp = Math.max(1, Math.min(unit.hpCap, Number(member.hp) || unit.hpCap));
        restoreTowerCarriedStatuses(unit, member.carriedStatuses, username, slot);
        // Some augments key their bonus to the ninja's own skills (heal bonuses).
        const definition = (Array.isArray(charactersData) ? charactersData : []).find((entry) => entry?.characterId === member.characterId) ||
            (Array.isArray(canonicalCharacters) ? canonicalCharacters : []).find((entry) => entry?.characterId === member.characterId);
        const skillIds = (definition?.skills || []).map((skill) => skill?.id).filter(Boolean);
        const leaderSlot = setup.team.findIndex((entry) => entry && !entry.dead && !entry.benched);
        [...new Set(member.scrolls)].forEach((key) => {
            applyTowerStatus(unit, buildScrollStatus(key, { skillIds }), username, slot);
            buildScrollBattleStartStatuses(key).forEach((status) => {
                if (status.scope === 'leader' && slot !== leaderSlot) return;
                applyTowerStatus(unit, status, username, slot);
            });
        });
    });
    const { encounter } = setup;
    const enemyIds = Array.isArray(encounter.enemyIds) ? encounter.enemyIds : [];
    (board[botUsername] || []).forEach((unit, slot) => {
        if (unit && enemyIds.length && !enemyIds[slot]) removeTowerUnitFromBattle(unit);
    });
    if (Array.isArray(encounter.hpCaps) && encounter.hpCaps.length) {
        towerBoss.applyBossVitality(board, botUsername, encounter.hpCaps);
    } else if (encounter.kind === 'boss') {
        towerBoss.applyBossVitality(board, botUsername);
    } else {
        const multiplier = Math.max(1, Number(encounter.hpMultiplier) || 1);
        (board[botUsername] || []).forEach((unit) => {
            if (!unit || unit.alive === false) return;
            unit.hpCap = Math.round((Number(unit.hpCap) || battleLogic.DEFAULT_HP || 100) * multiplier);
            unit.hp = unit.hpCap;
        });
    }
    if (encounter.duel) {
        [[username, board[username]], [botUsername, board[botUsername]]].forEach(([owner, units]) => {
            (units || []).forEach((unit, slot) => {
                if (unit && unit.alive !== false) applyTowerStatus(unit, towerRun.DUEL_RULE_STATUS, owner, slot);
            });
        });
    }
    (encounter.affixes || []).forEach((affixId) => {
        const affix = towerRun.AFFIXES[affixId];
        if (!affix) return;
        (board[botUsername] || []).forEach((unit, slot) => unit?.alive !== false && applyTowerStatus(unit, {
            statusId: `tower_affix_${affix.id}`,
            duration: 99,
            metadata: {
                helpful: true, permanent: true, cannotBeCleansed: true, fromPassive: true,
                sourceSkillName: `${affix.name} (Tower Affix)`,
                statusIcon: `assets/tower/affix-${affix.id}.svg`,
                tooltipText: affix.description,
                ...affix.metadata,
            },
        }, botUsername, slot));
    });
};

const buildTowerMatch = async ({ username, runId, setup }) => {
    const team = setup.team.map((member) => resolveTowerRosterIndex(member.characterId));
    // An empty enemy slot still needs a unit on the board; it is removed from the battle
    // before the match starts (applyTowerSetupToBoard).
    const leaderId = setup.encounter.enemyIds.find(Boolean);
    const enemyTeam = setup.encounter.enemyIds.map((id) => resolveTowerRosterIndex(id || leaderId));
    if (team.length !== 3 || enemyTeam.length !== 3 || [...team, ...enemyTeam].some((index) => index < 0)) {
        throw new Error('A Tower battle could not resolve its characters.');
    }
    const { encounter } = setup;
    const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const botPlayer = createBattleBotPlayer({
        matchId, team: enemyTeam, ladderLevel: 1, displayName: encounter.name,
    });
    botPlayer.profile = {
        ...botPlayer.profile,
        avatarUrl: charactersData?.[enemyTeam[0]]?.facePicture || DEFAULT_PROFILE_AVATAR,
        equippedTitle: `${TOWER_KIND_TITLES[encounter.kind] || 'Tower'} · Floor ${encounter.floor}`,
        equippedBorder: '',
    };
    const livingCount = setup.team.filter((member) => !member.dead && !member.benched).length;
    const enemyCount = setup.encounter.enemyIds.filter(Boolean).length;
    const aliveLookup = { [username]: livingCount, [botPlayer.username]: enemyCount };
    botPlayer.aliveCount = enemyCount;
    const playerDocs = [{ username, team, aliveCount: livingCount }, botPlayer];
    const board = battleLogic.buildInitialBoard(playerDocs, charactersData);
    if (board[username]?.length !== 3 || board[botPlayer.username]?.length !== 3) {
        throw new Error('A Tower battle could not initialize both teams.');
    }
    applyTowerSetupToBoard({ board, username, botUsername: botPlayer.username, setup });

    // The player always opens a Tower battle, so a boss's first telegraph is seen before it acts.
    const built = buildMatch([username, botPlayer.username], aliveLookup, {
        matchId, displayNames: { [botPlayer.username]: botPlayer.displayName },
    });
    if (built.currentTurn !== username) {
        built.turnOrder = [username, botPlayer.username];
        built.currentTurn = username;
        const initialized = initializeEconomyState(built.turnOrder, username);
        built.chakraPools = initialized.chakraPools;
        built.economy = initialized.economy;
        built.turnExpiresAt = initialized.turnExpiresAt
            ? new Date(new Date(initialized.turnExpiresAt).getTime() + MATCH_FOUND_HOLD_MS)
            : built.matchStartsAt;
    }
    // Chakra left over from the last Tower battle opens this one, on top of the opening gain,
    // plus any chakra Standard-mode augments add at the start of a battle.
    [setup.chakra, setup.bonusChakra].forEach((extra) => {
        if (!extra || !built.chakraPools?.[username]) return;
        const pool = { ...built.chakraPools[username] };
        Object.entries(extra).forEach(([type, amount]) => {
            if (pool[type] !== undefined) pool[type] += Math.max(0, Math.floor(Number(amount) || 0));
        });
        built.chakraPools[username] = pool;
    });

    const matchDocument = {
        matchId: built.matchId,
        mode: 'tower',
        status: 'active',
        createdAt: new Date(),
        matchStartsAt: built.matchStartsAt,
        chakraPools: built.chakraPools,
        economy: built.economy,
        pendingTurns: built.pendingTurns,
        currentTurn: built.currentTurn,
        turnStartedAt: built.turnStartedAt,
        turnOrder: built.turnOrder,
        turnExpiresAt: built.turnExpiresAt,
        board,
        players: playerDocs,
        botMatch: {
            enabled: true,
            displayName: botPlayer.displayName,
            ...(encounter.kind !== 'battle' ? { elite: true } : {}),
        },
        towerEncounter: {
            runId,
            kind: encounter.kind,
            floor: encounter.floor,
            totalFloors: encounter.totalFloors || towerRun.TOTAL_FLOORS,
            name: encounter.name,
            duel: Boolean(encounter.duel),
            final: Boolean(encounter.final) || (encounter.kind === 'boss' && !encounter.bossId),
            standard: Boolean(encounter.standard),
            checkpoint: encounter.checkpoint || null,
            carries: encounter.carries || null,
            affixes: (encounter.affixes || []).slice(),
            boss: encounter.kind === 'boss' ? towerBoss.createBossState(encounter.bossId, encounter.bossDef || null) : null,
        },
    };
    // Per-battle augment memory, battle-start augment statuses, and the player's turn 1.
    towerAugmentEffects.initBattle(matchDocument, {
        username, botUsername: botPlayer.username, setup, characters: rosterForMatch(matchDocument),
    });
    if (matchDocument.towerEncounter.boss) {
        matchDocument.towerEncounter.boss.intent = towerBoss.computeNextIntent({
            state: matchDocument.towerEncounter.boss,
            match: matchDocument,
            botUsername: botPlayer.username,
            playerUsername: username,
            characters: rosterForMatch(matchDocument),
            battleLogic,
        });
    }
    quickMatches.set(matchDocument.matchId, {
        players: built.turnOrder,
        createdAt: matchDocument.createdAt,
        matchStartsAt: matchDocument.matchStartsAt,
        turnOrder: matchDocument.turnOrder,
        currentTurn: matchDocument.currentTurn,
        turnStartedAt: matchDocument.turnStartedAt,
        chakraPools: matchDocument.chakraPools,
        economy: matchDocument.economy,
        pendingTurns: matchDocument.pendingTurns,
        turnExpiresAt: matchDocument.turnExpiresAt,
    });
    await insertMatchActive(matchDocument);
    userToMatch.set(username, { matchId: matchDocument.matchId, opponent: botPlayer.displayName });
    return matchDocument;
};

// A boss's telegraphed technique is always fuelled: grant exactly the chakra it is missing.
const fundTowerBossSkill = ({ match, username, skill, actorState }) => {
    const pool = match.chakraPools?.[username];
    if (!pool || !skill) return;
    const pending = getPendingTurn(match, username);
    const { reservedSpecific, requiredRandom } = battleLogic.computeEffectiveEnergyCost({ skill, actorState });
    chakraTypes.forEach((type) => {
        const need = Number(reservedSpecific[type]) || 0;
        if ((Number(pool[type]) || 0) < need) pool[type] = need;
    });
    const spare = chakraTypes.reduce((sum, type) =>
        sum + Math.max(0, (Number(pool[type]) || 0) - (Number(reservedSpecific[type]) || 0)), 0);
    const deficit = (Number(pending.unresolvedRandom) || 0) + (Number(requiredRandom) || 0) - spare;
    if (deficit > 0) pool.taijutsu = (Number(pool.taijutsu) || 0) + deficit;
};

const clearScheduledBattleBotQueueCheck = (username) => {
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!normalizedUsername) return;
    const timer = battleBotQueueTimers.get(normalizedUsername);
    if (timer) {
        clearTimeout(timer);
        battleBotQueueTimers.delete(normalizedUsername);
    }
};

const scheduleBattleBotQueueCheck = ({ username, mode = 'quick', userProfile = null }) => {
    if (!BATTLE_BOTS_ENABLED || (mode !== 'quick' && mode !== 'ladder')) {
        return;
    }
    const normalizedUsername = typeof username === 'string' ? username.trim().toLowerCase() : '';
    if (!normalizedUsername) return;
    clearScheduledBattleBotQueueCheck(username);
    const queued = findQueuedEntry(username, mode);
    if (!queued?.entry || queued.entry.allowBattleBot === false) {
        return;
    }
    const queuedAtMs = new Date(queued.entry.queuedAt || Date.now()).getTime();
    const elapsedMs = Number.isNaN(queuedAtMs) ? 0 : Date.now() - queuedAtMs;
    const delayMs = Math.max(0, getBattleBotQueueWaitMs(queued.entry) - elapsedMs);
    const timer = setTimeout(async () => {
        battleBotQueueTimers.delete(normalizedUsername);
        try {
            const latestQueued = findQueuedEntry(username, mode);
            if (!latestQueued?.entry || latestQueued.entry.allowBattleBot === false) {
                return;
            }
            if (userToMatch.has(username)) {
                return;
            }
            const existingMatch = await matchesCollection.findOne({
                'players.username': username,
                status: { $ne: 'ended' },
            });
            if (existingMatch) {
                const opponentEntry = (existingMatch.players || []).find((player) => player?.username !== username);
                userToMatch.set(username, {
                    matchId: existingMatch.matchId,
                    opponent: opponentEntry ? getPlayerDisplayName(opponentEntry) : GAME_BOT_DISPLAY_NAME,
                });
                scheduleBattleBotTurn(existingMatch);
                return;
            }
            let normalizedProfile = userProfile && typeof userProfile === 'object' ? userProfile : null;
            if (!normalizedProfile) {
                const user = await usersCollection.findOne(
                    { username },
                    { projection: { _id: 1, username: 1, createdAt: 1, profile: 1 } }
                );
                normalizedProfile = normalizeUserProfile(user || {});
            }
            const botMatch = await maybeCreateBattleBotMatch({
                username,
                mode,
                userProfile: normalizedProfile,
            });
            if (botMatch) {
                scheduleBattleBotTurn(botMatch);
            }
        } catch (error) {
            console.error('Battle bot queue check failed:', error);
        }
    }, delayMs);
    battleBotQueueTimers.set(normalizedUsername, timer);
};

const maybeCreateBattleBotMatch = async ({ username, mode, userProfile = null }) => {
    if (!BATTLE_BOTS_ENABLED || (mode !== 'quick' && mode !== 'ladder')) {
        return null;
    }
    const queued = findQueuedEntry(username, mode);
    if (!queued?.entry) {
        return null;
    }
    const queuedAtMs = new Date(queued.entry.queuedAt || Date.now()).getTime();
    if (Number.isNaN(queuedAtMs) || Date.now() - queuedAtMs < getBattleBotQueueWaitMs(queued.entry)) {
        return null;
    }
    if (queued.entry.allowBattleBot === false) {
        return null;
    }
    removeQueuedEntry(username, mode);
    const matchDocument = await buildBattleBotMatch({
        username,
        team: queued.entry.team,
        mode,
        playerProfile: userProfile,
    });
    return matchDocument;
};

// War battles share the private queue; `warSetId` keeps a war entry from
// pairing with a private game, or with a different set, between the same players.
const dequeuePrivateOpponent = (username, targetUsername, warSetId = '') => {
    const normalizedTarget = typeof targetUsername === 'string' ? targetUsername.trim().toLowerCase() : '';
    if (!normalizedTarget) return null;
    const opponent = privateQueue.find((entry) => {
        const entryTarget = typeof entry?.targetUsername === 'string'
            ? entry.targetUsername.trim().toLowerCase()
            : '';
        return (
            entry.username !== username &&
            entry.username.toLowerCase() === normalizedTarget &&
            entryTarget === username.toLowerCase() &&
            (entry.warSetId || '') === (warSetId || '')
        );
    });
    if (!opponent) return null;
    privateQueue = privateQueue.filter((entry) => entry.username !== opponent.username);
    clearScheduledBattleBotQueueCheck(opponent.username);
    return opponent;
};

const getAliveCountForUser = (match, username) => {
    const playerEntry = (match.players || []).find((p) => p.username === username);
    if (playerEntry && Number.isInteger(playerEntry.aliveCount)) {
        return playerEntry.aliveCount;
    }
    if (Array.isArray(playerEntry?.team)) {
        return playerEntry.team.length;
    }
    return 0;
};

const getTeamStatusFlagCount = (match, username, flagName) => {
    if (!match || !username || !flagName) return 0;
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    let count = 0;
    units.forEach((unit, slot) => {
        if (!unit || unit.alive === false) return;
        const state = battleLogic.getUnitState(match, username, slot);
        const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
        statuses.forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining > 0 && Boolean(status?.metadata?.[flagName])) {
                count += 1;
            }
        });
    });
    return count;
};

const getTeamStatusMetadataSum = (match, username, metadataKey) => {
    if (!match || !username || !metadataKey) return 0;
    const units = Array.isArray(match.board?.[username]) ? match.board[username] : [];
    let total = 0;
    units.forEach((unit, slot) => {
        if (!unit || unit.alive === false) return;
        const state = battleLogic.getUnitState(match, username, slot);
        const statuses = Array.isArray(state?.statuses) ? state.statuses : [];
        statuses.forEach((status) => {
            const remaining = Number(status?.remainingTurns) || 0;
            if (remaining <= 0) return;
            total += Number(status?.metadata?.[metadataKey]) || 0;
        });
    });
    return Math.max(0, total);
};

const ensureMatchTurnData = async (match) => {
    if (!match || match.currentTurn) {
        return match;
    }
    const usernames = (match.players || []).map((p) => p.username).filter(Boolean);
    const { turnOrder, currentTurn } = pickInitialTurn(usernames);
    const turnStartedAt = new Date();
    const turnExpiresAt = new Date(Date.now() + getTurnDurationMsForUser(match, currentTurn));
    await updateMatchActive(match.matchId,
        { $set: { currentTurn, turnOrder, turnStartedAt, turnExpiresAt } }
    );
    return { ...match, currentTurn, turnOrder, turnStartedAt, turnExpiresAt };
};

const ensureMatchEconomy = async (match) => {
    if (!match) return match;
    let changed = false;
    const usernames = (match.players || []).map((p) => p.username).filter(Boolean);

    if (!match.chakraPools || !match.economy) {
        const { chakraPools, economy, turnExpiresAt } = initializeEconomyState(
            usernames,
            match.currentTurn
        );
        match.chakraPools = chakraPools;
        match.economy = economy;
        match.turnStartedAt = match.turnStartedAt || new Date();
        match.turnExpiresAt = match.turnExpiresAt || turnExpiresAt;
        changed = true;
    } else {
        // Backfill missing users or keys
        match.chakraPools = match.chakraPools || {};
        match.economy.turnCounts = match.economy.turnCounts || {};
        match.economy.startGranted = match.economy.startGranted || {};
        match.economy.lastChakraGain = match.economy.lastChakraGain || {};
        usernames.forEach((u) => {
            if (!match.chakraPools[u]) {
                match.chakraPools[u] = createEmptyChakraPool();
                changed = true;
            }
            if (!Number.isInteger(match.economy.turnCounts[u])) {
                match.economy.turnCounts[u] = 0;
                changed = true;
            }
            if (typeof match.economy.startGranted[u] !== 'boolean') {
                match.economy.startGranted[u] = false;
                changed = true;
            }
            if (!Array.isArray(match.economy.lastChakraGain[u])) {
                match.economy.lastChakraGain[u] = [];
                changed = true;
            }
        });
        if (!match.turnStartedAt) {
            match.turnStartedAt = new Date();
            changed = true;
        }
        if (!match.turnExpiresAt) {
            match.turnExpiresAt = new Date(Date.now() + getTurnDurationMsForUser(match, match.currentTurn));
            changed = true;
        }
    }

    // Ensure first-turn start gain happens once per player
    const current = match.currentTurn;
    if (
        current &&
        !match.economy.startGranted[current] &&
        match.economy.turnCounts[current] === 0
    ) {
        const gains = generateRandomChakra(1, match.chakraPools[current]);
        match.chakraPools[current] = applyChakraGain(match.chakraPools[current], gains);
        match.economy.startGranted[current] = true;
        match.economy.lastChakraGain[current] = gains;
        changed = true;
    }

    if (changed) {
        await updateMatchActive(match.matchId,
            {
                $set: {
                    chakraPools: match.chakraPools,
                    economy: match.economy,
                    turnStartedAt: match.turnStartedAt,
                    turnExpiresAt: match.turnExpiresAt,
                },
            }
        );
    }
    return match;
};

const ensurePendingTurnState = async (match) => {
    if (!match) return match;
    let changed = false;
    const usernames = (match.players || []).map((p) => p.username).filter(Boolean);
    if (!match.pendingTurns || typeof match.pendingTurns !== 'object') {
        match.pendingTurns = {};
        changed = true;
    }
    usernames.forEach((username) => {
        const pending = match.pendingTurns[username];
        if (!pending || typeof pending !== 'object') {
            match.pendingTurns[username] = makeEmptyPendingTurn();
            changed = true;
            return;
        }
        const normalized = clampPendingTurnRandom(pending, match.chakraPools?.[username] || {});
        if (JSON.stringify(normalized) !== JSON.stringify(pending)) {
            match.pendingTurns[username] = normalized;
            changed = true;
        }
    });
    if (changed) {
        await updateMatchActive(match.matchId,
            {
                $set: {
                    pendingTurns: match.pendingTurns,
                },
            }
        );
    }
    return match;
};

const getPendingTurn = (match, username) => {
    if (!match || !username) return makeEmptyPendingTurn();
    const pending = match.pendingTurns?.[username];
    return clonePendingTurn(pending || makeEmptyPendingTurn());
};

const hasPendingTurnStartChoice = (pendingTurn) =>
    Boolean(
        pendingTurn?.turnStartChoice &&
            Array.isArray(pendingTurn.turnStartChoice.options) &&
            pendingTurn.turnStartChoice.options.length > 0
    );

const persistMatchState = async (match, fields = {}) => {
    await updateMatchActive(match.matchId, { $set: fields });
    if (quickMatches.has(match.matchId)) {
        quickMatches.set(match.matchId, {
            ...(quickMatches.get(match.matchId) || {}),
            ...fields,
        });
    }
};

const getBattleBotPlayer = (match) =>
    Array.isArray(match?.players) ? match.players.find((player) => player?.isBot) || null : null;

const getBattleBotUsername = (match) => getBattleBotPlayer(match)?.username || null;

const isBattleBotTurn = (match) => isGameBotUsername(match?.currentTurn || '');

const isPassiveBattleBotMatch = (match) => Boolean(match?.botMatch?.passive);

const botCanAffordSkill = ({ match, username, skill, actorState }) => {
    const pool = match?.chakraPools?.[username];
    if (!pool || !skill) {
        return false;
    }
    const pending = getPendingTurn(match, username);
    const { reservedSpecific, requiredRandom } = battleLogic.computeEffectiveEnergyCost({
        skill,
        actorState,
    });
    for (const type of chakraTypes) {
        if ((Number(pool[type]) || 0) < (Number(reservedSpecific[type]) || 0)) {
            return false;
        }
    }
    const remainingPool = chakraTypes.reduce((sum, type) => {
        const remaining = (Number(pool[type]) || 0) - (Number(reservedSpecific[type]) || 0);
        return sum + Math.max(0, remaining);
    }, 0);
    return remainingPool >= Math.max(0, Number(pending.unresolvedRandom) || 0) + requiredRandom;
};

const chooseBattleBotTargetSelection = (options = {}) => {
    const targets = Array.isArray(options.targets) ? options.targets : [];
    if (!targets.length) {
        return null;
    }
    if (options.mode === 'single' || options.mode === 'self') {
        return [targets[Math.floor(Math.random() * targets.length)]];
    }
    return targets;
};

const assignBattleBotRandomChakra = ({ match, username }) => {
    const pending = getPendingTurn(match, username);
    while ((pending.unresolvedRandom || 0) > 0) {
        const pool = match?.chakraPools?.[username] || createEmptyChakraPool();
        const chakraType = battleBot.pickRandomChakraType(pool, chakraTypes);
        if (!chakraType) {
            break;
        }
        adjustRandomAssignment({ match, username, chakraType, delta: 1 });
        const nextPending = getPendingTurn(match, username);
        pending.unresolvedRandom = nextPending.unresolvedRandom;
    }
};

const resolveTurnStartChoiceForUser = ({ match, username, choiceKey }) => {
    const pendingTurn = getPendingTurn(match, username);
    const prompt = pendingTurn.turnStartChoice;
    if (!hasPendingTurnStartChoice(pendingTurn) || !prompt) {
        throw new Error('No turn-start choice is pending.');
    }
    const option = Array.isArray(prompt.options)
        ? prompt.options.find((entry) => entry?.key === choiceKey)
        : null;
    if (!option) {
        throw new Error('Invalid turn-start choice.');
    }
    const sourceUnit = Array.isArray(match.board?.[username]) ? match.board[username][prompt.actorSlot] : null;
    const targetPick = battleLogic.selectTurnStartChoiceTarget({
        match,
        actingUsername: username,
        choice: option,
    });
    if (!targetPick?.unit) {
        throw new Error('No valid target available.');
    }
    const targetUnit = targetPick.unit;
    const targetState = battleLogic.getUnitState(match, targetPick.username, targetPick.slot);
    const effect = option.effect || {};
    const effectType = typeof effect.type === 'string' ? effect.type.trim().toLowerCase() : '';
    if ((effectType === 'heal' || effectType === 'cleanse_harmful') && targetUnit.alive === false) {
        throw new Error('No valid living ally is available.');
    }
    if (effectType === 'revive' && targetUnit.alive !== false) {
        throw new Error('No dead ally is available.');
    }
    if (effectType === 'heal') {
        battleLogic.applyHealToUnit(targetUnit, Math.max(0, Number(effect.amount) || 0));
    } else if (effectType === 'cleanse_harmful') {
        battleLogic.cleanseHarmfulStatuses(targetUnit, effect.count);
    } else if (effectType === 'revive') {
        battleLogic.reviveUnitToHp(targetUnit, Math.max(1, Number(effect.amount) || 30));
        targetState.statuses = Array.isArray(targetState.statuses) ? targetState.statuses : [];
    } else {
        throw new Error('Unsupported choice effect.');
    }

    match.players.forEach((player) => {
        if (!player?.username) return;
        player.aliveCount = getAliveCountForUser(match, player.username);
    });

    const sourceState = sourceUnit ? battleLogic.getUnitState(match, username, prompt.actorSlot) : null;
    if (sourceState && prompt.sourceStatusId) {
        const status = Array.isArray(sourceState.statuses)
            ? sourceState.statuses.find((entry) => entry?.id === prompt.sourceStatusId)
            : null;
        if (status) {
            const metadata = status?.metadata && typeof status.metadata === 'object' ? { ...status.metadata } : {};
            metadata.turnStartChoiceQueued = false;
            metadata.turnStartChoiceUsesUsed = Math.max(0, Number(metadata.turnStartChoiceUsesUsed) || 0) + 1;
            status.metadata = metadata;
            const maxUses = Math.max(0, Number(metadata.turnStartChoiceMaxUses) || 0);
            if (maxUses > 0 && metadata.turnStartChoiceUsesUsed >= maxUses) {
                status.metadata = {
                    ...metadata,
                    tooltipText: "Doctor's Bag has been used.",
                    turnStartChoiceQueued: false,
                };
            }
        }
    }
    pendingTurn.turnStartChoice = null;
    match.pendingTurns[username] = pendingTurn;
};

const runBattleBotTurn = async (matchId) => {
    if (!matchId || activeBattleBotTurns.has(matchId)) {
        return;
    }
    activeBattleBotTurns.add(matchId);
    try {
        const match = await getMatchActive(matchId);
        if (!match) {
            return;
        }
        const hydratedTurn = await ensureMatchTurnData(match);
        const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
        const hydratedPending = await ensurePendingTurnState(hydratedEcon);
        const hydratedBoard = await ensureBoardState(hydratedPending);
        const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
        if (!hydrated || hydrated.status === 'ended' || !isBattleBotTurn(hydrated)) {
            return;
        }
        const username = hydrated.currentTurn;
        const pendingTurn = getPendingTurn(hydrated, username);
        const passiveBot = isPassiveBattleBotMatch(hydrated);
        if (!passiveBot && hasPendingTurnStartChoice(pendingTurn)) {
            const choice = Array.isArray(pendingTurn.turnStartChoice?.options)
                ? pendingTurn.turnStartChoice.options[0]
                : null;
            if (choice?.key) {
                resolveTurnStartChoiceForUser({
                    match: hydrated,
                    username,
                    choiceKey: choice.key,
                });
            }
        }

        const towerBossTurn = isTowerBossMatch(hydrated);
        if (!passiveBot) {
            let skipActorSlots = [];
            if (towerBossTurn) {
                // The scripted boss acts first; the regular bot plays every unit it did not move.
                const scripted = towerBoss.runScriptedBossTurn({
                    state: hydrated.towerEncounter.boss,
                    match: hydrated,
                    botUsername: username,
                    playerUsername: getTowerPlayerUsername(hydrated),
                    characters: rosterForMatch(hydrated),
                    battleLogic,
                    fundSkill: ({ skill, actorState }) => fundTowerBossSkill({ match: hydrated, username, skill, actorState }),
                    queue: ({ actorSlot, skillIndex, targetSelection }) => queueSkillForActorSlot({
                        match: hydrated, username, actorSlot, skillIndex, targetSelection, classChoice: null,
                    }),
                });
                skipActorSlots = scripted.usedSlots;
            }
            battleBot.planBattleBotTurn({
                match: hydrated,
                username,
                elite: isEliteEncounterMatch(hydrated) || isTowerEliteMatch(hydrated),
                characters: rosterForMatch(hydrated),
                battleLogic,
                skipActorSlots,
                canAfford: ({ skill, actorState }) => botCanAffordSkill({ match: hydrated, username, skill, actorState }),
                queue: ({ actorSlot, skillIndex, targetSelection, classChoice }) => queueSkillForActorSlot({
                    match: hydrated, username, actorSlot, skillIndex, targetSelection, classChoice,
                }),
            });
        }

        assignBattleBotRandomChakra({ match: hydrated, username });
        const updated = await finalizeTurn(hydrated, username);
        if (towerBossTurn) {
            const after = updated || hydrated;
            const bossState = after.towerEncounter?.boss;
            if (bossState && after.status !== 'ended') {
                bossState.intent = towerBoss.computeNextIntent({
                    state: bossState,
                    match: after,
                    botUsername: username,
                    playerUsername: getTowerPlayerUsername(after),
                    characters: rosterForMatch(after),
                    battleLogic,
                });
            }
            await updateMatchActive(after.matchId, { $set: { towerEncounter: after.towerEncounter } });
        }
        await broadcastMatchState(updated || hydrated);
        if (updated && isBattleBotTurn(updated)) {
            scheduleBattleBotTurn(updated);
        }
    } finally {
        activeBattleBotTurns.delete(matchId);
    }
};

function scheduleBattleBotTurn(match) {
    if (!match || match.status === 'ended' || !isBattleBotTurn(match)) {
        return;
    }
    const matchId = match.matchId;
    if (!matchId || activeBattleBotTurns.has(matchId) || scheduledBattleBotTurns.has(matchId)) {
        return;
    }
    const matchStartsAtMs = match.matchStartsAt ? new Date(match.matchStartsAt).getTime() : Date.now();
    const turnStartedAtMs = match.turnStartedAt ? new Date(match.turnStartedAt).getTime() : matchStartsAtMs;
    const earliestActionAtMs = Math.max(
        matchStartsAtMs,
        Number.isNaN(turnStartedAtMs) ? matchStartsAtMs : turnStartedAtMs + getBattleBotActionDelayMs()
    );
    const delayMs = Math.max(0, earliestActionAtMs - Date.now());
    scheduledBattleBotTurns.add(matchId);
    setTimeout(() => {
        scheduledBattleBotTurns.delete(matchId);
        runBattleBotTurn(matchId).catch((error) => {
            console.error('Battle bot turn failed:', error);
        });
    }, delayMs);
}

const normalizeClassChoice = (value) =>
    typeof value === 'string' ? value.trim().toLowerCase() : '';

const queueSkillForActorSlot = ({ match, username, actorSlot, skillIndex, targetSelection, classChoice }) => {
    const pool = match.chakraPools?.[username];
    if (!pool) {
        throw new Error('Chakra pool unavailable.');
    }
    const pending = getPendingTurn(match, username);
    const actorKey = String(actorSlot);
    const existing = pending.queuedByActorSlot[actorKey];
    if (existing) {
        chakraTypes.forEach((type) => {
            pool[type] = (pool[type] || 0) + (existing.reservedSpecific?.[type] || 0);
        });
        pending.unresolvedRandom = Math.max(0, pending.unresolvedRandom - (existing.requiredRandom || 0));
        delete pending.queuedByActorSlot[actorKey];
        pending.queueOrder = pending.queueOrder.filter((slot) => slot !== actorSlot);
        const clamped = clampPendingTurnRandom(pending, pool);
        pending.unresolvedRandom = clamped.unresolvedRandom;
        pending.randomAssignments = clamped.randomAssignments;
        pending.queueOrder = clamped.queueOrder;
    }
    const actorBoard = match.board?.[username] || [];
    const actorUnit = actorBoard[actorSlot];
    if (!actorUnit || actorUnit.alive === false) {
        throw new Error('Actor is unavailable.');
    }
    const actorState = battleLogic.getUnitState(match, username, actorSlot);
    if (battleLogic.isActorUnableToUseSkills(actorState)) {
        throw new Error('Actor is stunned and cannot use skills.');
    }
    const rosterIndex = actorUnit?.rosterIndex;
    const roster = rosterForMatch(match);
    const skill = battleLogic.resolveEffectiveSkill({
        characters: roster,
        rosterIndex,
        skillIndex,
        actorState,
    });
    if (!skill) {
        throw new Error('Skill not found.');
    }
    const classChoiceOptions = Array.isArray(skill?.classChoiceOptions)
        ? skill.classChoiceOptions.map((entry) => normalizeClassChoice(entry)).filter(Boolean)
        : [];
    const normalizedClassChoice = normalizeClassChoice(classChoice);
    if (normalizedClassChoice && classChoiceOptions.length > 0 && !classChoiceOptions.includes(normalizedClassChoice)) {
        throw new Error('Invalid class choice.');
    }
    if (battleLogic.isSkillIndexBlockedForActor(actorState, skillIndex)) {
        throw new Error('This skill is unusable this turn.');
    }
    const baseSkill = Array.isArray(roster?.[rosterIndex]?.skills)
        ? roster[rosterIndex].skills[skillIndex]
        : null;
    const cooldownSkillId =
        skill?.useBaseSkillCooldown && baseSkill?.id ? baseSkill.id : skill?.id || baseSkill?.id || null;
    if (cooldownSkillId && battleLogic.getSkillCooldownRemaining(actorState, cooldownSkillId) > 0) {
        throw new Error('Skill is on cooldown.');
    }
    const { reservedSpecific, requiredRandom } = battleLogic.computeEffectiveEnergyCost({
        skill,
        actorState,
    });
    chakraTypes.forEach((type) => {
        if ((pool[type] || 0) < reservedSpecific[type]) {
            throw new Error('Not enough chakra.');
        }
    });
    chakraTypes.forEach((type) => {
        pool[type] = (pool[type] || 0) - reservedSpecific[type];
    });
    if (getTotalChakra(pool) < pending.unresolvedRandom + requiredRandom) {
        chakraTypes.forEach((type) => {
            pool[type] = (pool[type] || 0) + reservedSpecific[type];
        });
        throw new Error('Not enough chakra for random cost.');
    }
    pending.queuedByActorSlot[actorKey] = {
        actorSlot,
        skillIndex,
        targetSelection,
        ...(normalizedClassChoice ? { classChoice: normalizedClassChoice } : {}),
        reservedSpecific,
        requiredRandom,
    };
    if (!pending.queueOrder.includes(actorSlot)) {
        pending.queueOrder.push(actorSlot);
    }
    pending.unresolvedRandom += requiredRandom;
    const clamped = clampPendingTurnRandom(pending, pool);
    pending.unresolvedRandom = clamped.unresolvedRandom;
    pending.randomAssignments = clamped.randomAssignments;
    pending.queueOrder = clamped.queueOrder;
    match.chakraPools[username] = pool;
    match.pendingTurns[username] = pending;
};

const cancelQueuedSkillForActorSlot = ({ match, username, actorSlot }) => {
    const pool = match.chakraPools?.[username];
    const pending = getPendingTurn(match, username);
    const actorKey = String(actorSlot);
    const existing = pending.queuedByActorSlot[actorKey];
    if (!pool || !existing) {
        return false;
    }
    chakraTypes.forEach((type) => {
        pool[type] = (pool[type] || 0) + (existing.reservedSpecific?.[type] || 0);
    });
    pending.unresolvedRandom = Math.max(0, pending.unresolvedRandom - (existing.requiredRandom || 0));
    delete pending.queuedByActorSlot[actorKey];
    pending.queueOrder = pending.queueOrder.filter((slot) => slot !== actorSlot);
    const clamped = clampPendingTurnRandom(pending, pool);
    pending.unresolvedRandom = clamped.unresolvedRandom;
    pending.randomAssignments = clamped.randomAssignments;
    pending.queueOrder = clamped.queueOrder;
    match.chakraPools[username] = pool;
    match.pendingTurns[username] = pending;
    return true;
};

const reorderQueuedSkills = ({ match, username, actorSlots }) => {
    const pending = getPendingTurn(match, username);
    const queuedKeys = new Set(Object.keys(pending.queuedByActorSlot || {}));
    const normalized = Array.isArray(actorSlots)
        ? actorSlots
              .map((slot) => Number.parseInt(slot, 10))
              .filter((slot) => Number.isInteger(slot) && slot >= 0)
        : [];
    const unique = [];
    normalized.forEach((slot) => {
        const key = String(slot);
        if (!queuedKeys.has(key)) return;
        if (unique.includes(slot)) return;
        unique.push(slot);
    });
    Object.keys(pending.queuedByActorSlot || {}).forEach((slotKey) => {
        const slot = Number.parseInt(slotKey, 10);
        if (!Number.isInteger(slot)) return;
        if (!unique.includes(slot)) {
            unique.push(slot);
        }
    });
    pending.queueOrder = unique;
    match.pendingTurns[username] = pending;
};

const adjustRandomAssignment = ({ match, username, chakraType, delta }) => {
    if (!chakraTypes.includes(chakraType)) {
        throw new Error('Invalid chakra type.');
    }
    if (delta !== 1 && delta !== -1) {
        throw new Error('Invalid delta.');
    }
    const pool = match.chakraPools?.[username];
    const pending = getPendingTurn(match, username);
    if (!pool) {
        throw new Error('Chakra pool unavailable.');
    }
    if (delta === 1) {
        if (pending.unresolvedRandom <= 0) {
            throw new Error('No unresolved random chakra.');
        }
        if ((pool[chakraType] || 0) <= 0) {
            throw new Error('Not enough chakra.');
        }
        pool[chakraType] -= 1;
        pending.randomAssignments[chakraType] = (pending.randomAssignments[chakraType] || 0) + 1;
        pending.unresolvedRandom -= 1;
    } else {
        if ((pending.randomAssignments[chakraType] || 0) <= 0) {
            throw new Error('No assigned chakra to remove.');
        }
        pending.randomAssignments[chakraType] -= 1;
        pool[chakraType] = (pool[chakraType] || 0) + 1;
        pending.unresolvedRandom += 1;
    }
    match.chakraPools[username] = pool;
    match.pendingTurns[username] = pending;
};

const hasQueuedSkills = (pending = {}) =>
    Boolean(pending?.queuedByActorSlot && Object.keys(pending.queuedByActorSlot).length > 0);

const exchangeChakra = ({ match, username, chakraType, cost = 4, spendAssignments = null }) => {
    if (!chakraTypes.includes(chakraType)) {
        throw new Error('Invalid chakra type.');
    }
    const pool = match.chakraPools?.[username];
    if (!pool) {
        throw new Error('Chakra pool unavailable.');
    }
    const exchangeCost = Math.max(1, Number(cost) || 4);
    if (getTotalChakra(pool) < exchangeCost) {
        throw new Error(`Need at least ${exchangeCost} chakra to exchange.`);
    }

    let normalizedAssignments = null;
    if (spendAssignments && typeof spendAssignments === 'object') {
        normalizedAssignments = createEmptyChakraPool();
        chakraTypes.forEach((type) => {
            const value = Number.parseInt(spendAssignments[type], 10);
            normalizedAssignments[type] = Math.max(0, Number.isFinite(value) ? value : 0);
        });
        const assignedTotal = chakraTypes.reduce(
            (sum, type) => sum + (normalizedAssignments[type] || 0),
            0
        );
        if (assignedTotal !== exchangeCost) {
            throw new Error(`Assign exactly ${exchangeCost} chakra.`);
        }
        const exceeds = chakraTypes.some(
            (type) => (normalizedAssignments[type] || 0) > (Number(pool[type]) || 0)
        );
        if (exceeds) {
            throw new Error('Assigned chakra exceeds available pool.');
        }
    }

    const actualSpendAssignments = createEmptyChakraPool();
    if (normalizedAssignments) {
        chakraTypes.forEach((type) => {
            actualSpendAssignments[type] = normalizedAssignments[type] || 0;
            pool[type] = Math.max(0, (Number(pool[type]) || 0) - (normalizedAssignments[type] || 0));
        });
    } else {
        let remaining = exchangeCost;
        chakraTypes.forEach((type) => {
            if (remaining <= 0) return;
            const available = Math.max(0, Number(pool[type]) || 0);
            const toSpend = Math.min(available, remaining);
            pool[type] = available - toSpend;
            actualSpendAssignments[type] = toSpend;
            remaining -= toSpend;
        });
        if (remaining > 0) {
            throw new Error('Unable to exchange chakra.');
        }
    }
    pool[chakraType] = (Number(pool[chakraType]) || 0) + 1;
    match.chakraPools[username] = pool;
    const pending = getPendingTurn(match, username);
    pending.chakraExchanges = Array.isArray(pending.chakraExchanges) ? pending.chakraExchanges : [];
    pending.chakraExchanges.push({
        gainType: chakraType,
        spendAssignments: actualSpendAssignments,
    });
    match.pendingTurns[username] = pending;
};

const resetPendingChakraExchanges = ({ match, username }) => {
    const pool = match?.chakraPools?.[username];
    const pending = getPendingTurn(match, username);
    const exchanges = Array.isArray(pending.chakraExchanges) ? pending.chakraExchanges : [];
    if (!pool || !exchanges.length || hasQueuedSkills(pending)) {
        return false;
    }
    exchanges.slice().reverse().forEach((exchange) => {
        const gainType = typeof exchange?.gainType === 'string' ? exchange.gainType.trim().toLowerCase() : '';
        if (chakraTypes.includes(gainType)) {
            pool[gainType] = Math.max(0, (Number(pool[gainType]) || 0) - 1);
        }
        const spendAssignments =
            exchange?.spendAssignments && typeof exchange.spendAssignments === 'object'
                ? exchange.spendAssignments
                : {};
        chakraTypes.forEach((type) => {
            pool[type] = (Number(pool[type]) || 0) + (Number(spendAssignments[type]) || 0);
        });
    });
    pending.chakraExchanges = [];
    match.chakraPools[username] = pool;
    match.pendingTurns[username] = pending;
    return true;
};

const ensureBoardState = async (match) => {
    if (!match) return match;
    let changed = false;
    const players = Array.isArray(match.players) ? match.players : [];
    const roster = rosterForMatch(match);
    if (!match.board) {
        match.board = battleLogic.buildInitialBoard(players, roster);
        changed = true;
    }
    // Backfill aliveCount and board entries
    players.forEach((player) => {
        if (!Number.isInteger(player.aliveCount)) {
            player.aliveCount = Array.isArray(player.team) ? player.team.length : 0;
            changed = true;
        }
        if (!match.board[player.username]) {
            match.board[player.username] = battleLogic.buildInitialBoard([player], roster)[player.username];
            changed = true;
        }
        const units = Array.isArray(match.board[player.username]) ? match.board[player.username] : [];
        let aliveCount = 0;
        units.forEach((unit, slot) => {
            if (!unit || typeof unit !== 'object') return;
            if (!Number.isInteger(unit.slot)) {
                unit.slot = slot;
                changed = true;
            }
            const numericHp = Number(unit.hp);
            if (!Number.isFinite(numericHp)) {
                unit.hp = battleLogic.DEFAULT_HP;
                changed = true;
            } else if (unit.hp !== numericHp) {
                unit.hp = numericHp;
                changed = true;
            }
            if (unit.hp <= 0) {
                if (unit.alive !== false) {
                    unit.alive = false;
                    changed = true;
                }
            } else if (unit.alive === false) {
                // Preserve explicit dead state only when hp is zero.
                unit.alive = true;
                changed = true;
            }
            const state = battleLogic.getUnitState(match, player.username, slot);
            if (!state || !Array.isArray(state.statuses) || typeof state.cooldowns !== 'object') {
                changed = true;
            }
            if (reconcileUnitPassive(unit, roster, battleLogic.buildInitialBoard)) {
                changed = true;
            }
            if (unit.alive !== false) {
                aliveCount += 1;
            }
        });
        if (player.aliveCount !== aliveCount) {
            player.aliveCount = aliveCount;
            changed = true;
        }
    });

    const alivePlayers = (match.players || []).filter(
        (player) => (Number(player?.aliveCount) || 0) > 0
    );
    if (players.length >= 2 && alivePlayers.length <= 1 && match.status !== 'ended') {
        const winner = alivePlayers.length === 1 ? alivePlayers[0].username : null;
        match.status = 'ended';
        match.winner = winner;
        match.surrenderedBy = null;
        match.endReason = 'elimination';
        match.endedAt = new Date();
        match.currentTurn = null;
        match.turnStartedAt = null;
        match.turnExpiresAt = null;
        match.ladderResults = await applyMatchCompletionRewards(
            match,
            winner,
            match.endedAt
        );
        matchSocketRooms.delete(match.matchId);
        await updateMatchActive(
            match.matchId,
            {
                $set: {
                    status: 'ended',
                    winner: match.winner,
                    surrenderedBy: match.surrenderedBy,
                    endReason: match.endReason,
                    endedAt: match.endedAt,
                    currentTurn: null,
                    turnStartedAt: null,
                    turnExpiresAt: null,
                    board: match.board,
                    players: match.players,
                    chakraPools: match.chakraPools,
                    economy: match.economy,
                    pendingTurns: match.pendingTurns,
                    combatEvents: Array.isArray(match.combatEvents) ? match.combatEvents.slice(-50) : [],
                    ladderResults: match.ladderResults || null,
                    missionResults: match.missionResults || null,
                    masteryResults: match.masteryResults || null,
                },
            }
        );
        quickMatches.delete(match.matchId);
        (match.players || []).forEach((player) => userToMatch.delete(player.username));
        return match;
    }

    if (changed) {
        await updateMatchActive(match.matchId,
            { $set: { board: match.board, players } }
        );
    }
    return match;
};

const finalizeTurn = async (match, username) => {
    if (!match || match.currentTurn !== username) return match;
    if (match.status === 'ended') return match;
    const roster = rosterForMatch(match);
    if (!match.board) {
        match.board = battleLogic.buildInitialBoard(match.players || [], roster);
    }
    const econ = match.economy;
    const pools = match.chakraPools;
    match.pendingTurns = match.pendingTurns || {};
    const blockedActorGainCount = getTeamStatusFlagCount(match, username, 'preventNextTurnChakraGain');
    if (isQuestCountedPlayer(match, username)) {
        // Counted from what the player sends this turn; a failed write never holds up the turn.
        recordQuestProgress(username, tallyQueuedQuestProgress(match.pendingTurns[username]))
            .catch((error) => console.error('Quest turn progress error:', error));
    }
    battleLogic.resolvePendingTurnSkills({
        match,
        actingUsername: username,
        characters: roster,
    });
    battleLogic.tickStatusesForTurnEnd({
        match,
        endingUsername: username,
    });
    battleLogic.tickCooldownsForTurnEnd({
        match,
        endingUsername: username,
    });
    if (isTowerMatch(match)) towerAugmentEffects.onTurnEnd(match, username);
    (match.players || []).forEach((player) => {
        const units = Array.isArray(match.board?.[player.username]) ? match.board[player.username] : [];
        player.aliveCount = units.reduce((sum, unit) => {
            if (!unit || typeof unit !== 'object') return sum;
            if ((Number(unit.hp) || 0) <= 0) {
                unit.alive = false;
            }
            return sum + (unit.alive === false ? 0 : 1);
        }, 0);
    });

    const alivePlayers = (match.players || []).filter(
        (player) => (Number(player?.aliveCount) || 0) > 0
    );
    if (alivePlayers.length <= 1) {
        const winner = alivePlayers.length === 1 ? alivePlayers[0].username : null;
        match.status = 'ended';
        match.winner = winner;
        match.surrenderedBy = null;
        match.endReason = 'elimination';
        match.endedAt = new Date();
        match.currentTurn = null;
        match.turnStartedAt = null;
        match.turnExpiresAt = null;
        match.ladderResults = await applyMatchCompletionRewards(
            match,
            match.winner,
            match.endedAt
        );
        await updateMatchActive(match.matchId,
            {
                $set: {
                    mode: match.mode || 'quick',
                    status: match.status,
                    winner: match.winner,
                    surrenderedBy: match.surrenderedBy,
                    endReason: match.endReason,
                    endedAt: match.endedAt,
                    currentTurn: match.currentTurn,
                    turnStartedAt: match.turnStartedAt,
                    turnExpiresAt: match.turnExpiresAt,
                    board: match.board,
                    players: match.players,
                    chakraPools: match.chakraPools,
                    economy: match.economy,
                    pendingTurns: match.pendingTurns,
                    combatEvents: Array.isArray(match.combatEvents) ? match.combatEvents.slice(-50) : [],
                    ladderResults: match.ladderResults || null,
                    missionResults: match.missionResults || null,
                    masteryResults: match.masteryResults || null,
                },
            }
        );
        quickMatches.delete(match.matchId);
        (match.players || []).forEach((player) => userToMatch.delete(player.username));
        return match;
    }

    econ.turnCounts[username] = econ.turnCounts[username] || 0;
    const aliveCount = Math.max(1, getAliveCountForUser(match, username));
    const additionalTurnGains = getTeamStatusMetadataSum(
        match,
        username,
        'additionalRandomChakraPerTurn'
    );
    const effectiveGainCount = Math.max(0, aliveCount - blockedActorGainCount);
    const periodicPassiveGains = battleLogic.getLivingTeamPassiveChakraCount(
        match, roster, username, 'teamRandomChakraEveryOwnTurns', econ.turnCounts[username] + 1
    );
    const turnGains = generateRandomChakra(
        effectiveGainCount + additionalTurnGains + periodicPassiveGains, pools[username]
    );
    pools[username] = applyChakraGain(pools[username], turnGains);
    econ.lastChakraGain[username] = turnGains;

    econ.turnCounts[username] += 1;

    const opponentEntry = match.players.find((p) => p.username !== username);
    const opponent = opponentEntry ? opponentEntry.username : username;
    const nextTurn = opponent;
    match.currentTurn = nextTurn;

    econ.turnCounts[nextTurn] = econ.turnCounts[nextTurn] || 0;
    if (!econ.startGranted[nextTurn] && econ.turnCounts[nextTurn] === 0) {
        const aliveCount = Math.max(1, getAliveCountForUser(match, nextTurn));
        const additionalStartGains = getTeamStatusMetadataSum(
            match,
            nextTurn,
            'additionalRandomChakraPerTurn'
        );
        const blockedNextStartCount = getTeamStatusFlagCount(
            match,
            nextTurn,
            'preventNextTurnChakraGain'
        );
        const effectiveStartGainCount = Math.max(0, aliveCount - blockedNextStartCount);
        const startGains = generateRandomChakra(effectiveStartGainCount + additionalStartGains, pools[nextTurn]);
        pools[nextTurn] = applyChakraGain(pools[nextTurn], startGains);
        econ.startGranted[nextTurn] = true;
        econ.lastChakraGain[nextTurn] = startGains;
    }

    battleLogic.queueTurnStartChoicePrompts({
        match,
        startingUsername: nextTurn,
    });
    if (isTowerMatch(match)) towerAugmentEffects.onTurnStart(match, nextTurn);

    match.turnStartedAt = new Date();
    match.turnExpiresAt = new Date(Date.now() + getTurnDurationMsForUser(match, nextTurn));
    match.pendingTurns[username] = makeEmptyPendingTurn();

    await updateMatchActive(match.matchId,
        {
            $set: {
                currentTurn: match.currentTurn,
                board: match.board,
                players: match.players,
                chakraPools: pools,
                economy: econ,
                pendingTurns: match.pendingTurns,
                combatEvents: Array.isArray(match.combatEvents) ? match.combatEvents.slice(-50) : [],
                turnStartedAt: match.turnStartedAt,
                turnExpiresAt: match.turnExpiresAt,
                ...(isTowerMatch(match) ? { towerEncounter: match.towerEncounter } : {}),
            },
        }
    );

    if (quickMatches.has(match.matchId)) {
        quickMatches.set(match.matchId, {
            ...(quickMatches.get(match.matchId) || {}),
            currentTurn: match.currentTurn,
            board: match.board,
            players: match.players,
            chakraPools: pools,
            economy: econ,
            pendingTurns: match.pendingTurns,
            turnStartedAt: match.turnStartedAt,
            turnExpiresAt: match.turnExpiresAt,
        });
    }

    return match;
};

const autoAdvanceTurnIfExpired = async (match) => {
    if (!match || !match.turnExpiresAt) return match;
    const pendingTurnChoice = getPendingTurn(match, match?.currentTurn || '');
    if (hasPendingTurnStartChoice(pendingTurnChoice)) {
        return match;
    }
    await ensureBoardState(match);
    const expiry =
        match.turnExpiresAt instanceof Date
            ? match.turnExpiresAt.getTime()
            : new Date(match.turnExpiresAt).getTime();
    if (Number.isNaN(expiry)) return match;
    if (Date.now() <= expiry) return match;
    return finalizeTurn(match, match.currentTurn);
};

async function ensureEarlyAccessNewsPost() {
    try {
        if (!newsPostsCollection) return;
        const welcomePost = await newsPostsCollection.findOne({
            title: 'Welcome to Naruto-Arena Early Access Weekend!',
        });
        if (!welcomePost) {
            await newsPostsCollection.insertOne({
                title: 'Welcome to Naruto-Arena Early Access Weekend!',
                content: `Welcome Shinobi! Early Access Weekend is officially live.\n\n` +
                    `### What's New & Ready to Play:\n` +
                    `- **Quick & Ladder Battles**: Queue against active players or automated battle bots.\n` +
                    `- **Mobile Optimization**: Complete viewport fit, pinch-zoom support, and touch UI polish.\n` +
                    `- **In-Game Surrender & Active Match Resume**: Never get stranded; resume your active match if disconnected.\n\n` +
                    `Found a bug or issue? Click **🐛 Report Bug** on any screen!`,
                author: 'Naruto-Arena Team',
                createdAt: new Date('2026-07-22T22:25:23.804Z'),
                updatedAt: new Date('2026-07-22T22:25:23.804Z'),
            });
            console.log('Seeded Early Access Welcome news announcement.');
        }

        const updatePost = await newsPostsCollection.findOne({
            title: 'Major Update: 27 New Shippuden Characters & Combat Overhaul!',
        });
        if (!updatePost) {
            const rawText = [
                'Welcome Shinobi! Today brings one of the biggest content updates to Naruto-Arena yet, featuring 27 brand new Shippuden and Akatsuki characters, a combat engine upgrade, and high-definition artwork across the board!',
                '🌟 27 New Characters Enter the Arena!',
                'Expand your team rosters and discover powerful new synergies with the arrival of the Shippuden era:',
                '• Team Kakashi / Yamato: Uzumaki Naruto (S), Haruno Sakura (S), Sai, Yamato, Hatake Kakashi (S)\n• Team Kurenai: Inuzuka Kiba (S), Aburame Shino (S), Hyuuga Hinata (S)\n• Team Asuma: Nara Shikamaru (S), Akimichi Chouji (S), Yamanaka Ino (S)\n• Team Gai: Rock Lee (S), Tenten (S), Hyuuga Neji (S), Maito Gai (S)\n• Sand Siblings: Kazekage Gaara, Kankuro (S), Temari (S)\n• Sound & Rogue Shinobi: Yakushi Kabuto (S), Orochimaru (S), Four Tails Kyuubi Naruto\n• Akatsuki & Body Doubles: Deidara, Hiruko (Sasori), Sasori of the Red Sand, Puppet Sasori, Kisame Body Double, Itachi Body Double\n• Flashback & Special Shinobi: Tsuchi Kin, Teuchi, Young Minato, Young Kushina, Young Itachi, Young Yahiko, Young Konan, Young Nagato',
                '---',
                '⚔️ Combat & Skill Engine Upgrades',
                '• Chakra Class Standardization: All skills now consistently utilize the Chakra class instead of legacy Energy types.\n• Accurate Chakra Costs: All 27 new character energy costs have been fine-tuned and verified for balanced competitive play.\n• Invulnerability Bypass: Skills designed to bypass invulnerability (e.g. Dead Soul Technique, Eight Trigrams Mountain Crusher, Rinnegan Domination) now reliably strike through defensive barriers.\n• Targeting Flexibility: Enhanced targeting rules supporting single-target (any unit), all-ally, and all-characters modes.',
                '---',
                '🎨 Visual & Mission Enhancements',
                '• HD Artwork & Icons: Full character portraits and custom skill icons restored and baked for all 97 shinobi.\n• Mission Hub Backdrops: 40+ mission illustration artworks refreshed.\n• Persistence & Performance: Improved character asset caching and database fallback reliability.',
                'Jump into Quick Play or Ladder matches now to try out new team compositions! If you notice any bugs, click 🐛 Report Bug to let us know.'
            ];
            const blocks = rawText.map((item) => {
                if (item === '---') return { type: 'divider', text: '' };
                return { type: 'paragraph', text: item };
            });
            const paragraphs = rawText.filter((t) => t !== '---');

            await newsPostsCollection.insertOne({
                title: 'Major Update: 27 New Shippuden Characters & Combat Overhaul!',
                blocks,
                paragraphs,
                changes: [],
                author: 'Naruto-Arena Team',
                createdAt: new Date(),
                updatedAt: new Date(),
            });
            console.log('Seeded 27 New Characters & Combat Overhaul news announcement.');
        }
    } catch (err) {
        console.warn('Failed to seed news posts:', err.message);
    }
}

async function initDb() {
    if (!DEFAULT_URI) {
        throw new Error('MONGODB_URI is required. Set it in your environment before starting the server.');
    }
    if (!JWT_SECRET) {
        throw new Error('JWT_SECRET is required. Set it in your environment before starting the server.');
    }
    mongoClient = new MongoClient(DEFAULT_URI);
    await mongoClient.connect();
    const db = mongoClient.db(DATABASE_NAME);
    usersCollection = db.collection(USERS_COLLECTION);
    matchesCollection = db.collection(MATCHES_COLLECTION);
    appStateCollection = db.collection(APP_STATE_COLLECTION);
    newsPostsCollection = db.collection(NEWS_POSTS_COLLECTION);
    bugsCollection = db.collection(BUGS_COLLECTION);
    promoCodesCollection = db.collection('promoCodes');
    await usersCollection.createIndex({ username: 1 }, { unique: true });
    await usersCollection.createIndex({ usernameLower: 1 });
    await usersCollection.createIndex({ 'passwordReset.tokenHash': 1 }, { sparse: true });
    await usersCollection.createIndex(
        { email: 1 },
        { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
    );
    await usersCollection.createIndex({ 'profile.ladder.ladderRank': 1 });
    await usersCollection.createIndex({ 'profile.ladder.wins': -1, 'profile.ladder.losses': 1 });
    await usersCollection.createIndex({ createdAt: -1 });
    await usersCollection.createIndex({ referralCode: 1 }, { unique: true, partialFilterExpression: { referralCode: { $type: 'string' } } });
    await usersCollection.createIndex({ 'referral.referrerId': 1 }, { partialFilterExpression: { 'referral.referrerId': { $exists: true } } });
    await matchesCollection.createIndex({ matchId: 1 }, { unique: true });
    await matchesCollection.createIndex({ status: 1, createdAt: -1 });
    await matchesCollection.createIndex({ mode: 1, status: 1, createdAt: -1 });
    await matchesCollection.createIndex({ 'players.username': 1, status: 1 });
    await matchesCollection.createIndex({ 'players.displayNameLower': 1 }, { sparse: true });
    await matchesCollection.createIndex({ mode: 1, createdAt: -1 });
    await appStateCollection.createIndex({ key: 1 }, { unique: true });
    await newsPostsCollection.createIndex({ createdAt: -1 });
    await bugsCollection.createIndex({ createdAt: -1 });
    await bugsCollection.createIndex({ status: 1 });
    characterHistoryCollection = db.collection('character_history');
    characterArtCollection = db.collection('character_art');
    await characterHistory.ensureIndexes();
    await characterArtCollection.createIndex({ file: 1 }, { unique: true });
    characterMasteryCollection = db.collection('character_mastery');
    characterMasteryAwardsCollection = db.collection('character_mastery_awards');
    characterMasteryLogCollection = db.collection('character_mastery_log');
    await masteryService.ensureIndexes();
    // The roster as stored before this boot's code updates: matches already running keep it,
    // and anything a code update changes is recorded in the characters' version history.
    const storedRosterBeforeBoot = await appStateCollection.findOne({ key: CHARACTERS_STATE_KEY });
    charactersData = await getStoredCharacters();
    characterCatalog = buildCharacterCatalog();
    await rosterVersions.initialize({ stored: storedRosterBeforeBoot, characters: charactersData });
    if (Array.isArray(storedRosterBeforeBoot?.characters)) {
        await characterHistory.record(diffRosters(storedRosterBeforeBoot.characters, charactersData), {
            savedBy: 'Code update (deploy)', action: 'code-update', rosterVersion: rosterVersions.version,
        });
    }
    await getStoredLadderRankTiers();
    await backfillUserProfiles();
    // News posts are managed in the ACP; restarting must not recreate deleted posts.
    console.log('Connected to MongoDB.');

    // Initialize routers after DB is ready
    const authRouter = require('./routes/auth.js')({
        referralService,
        loginLimiter,
        registerLimiter,
        loginSchema,
        registerSchema,
        usersCollection,
        normalizeUserProfile,
        buildDefaultUserProfile,
        recalculatePlayerLadderStandings,
        signSession,
        setSessionCookie,
        clearSessionCookie,
        serializeUserForClient,
        sessionUserCache,
        SESSION_COOKIE_NAME
    });
    app.use('/api', authRouter);
    app.use('/api', require('./routes/recovery')({
        usersCollection,
        invalidateSessions(username) {
            sessionUserCache.clear();
            for (const ws of wsConnections) {
                if (ws.username === username) ws.close(1008, 'Please sign in again');
            }
        },
    }));

    const bugsRouter = require('./routes/bugs.js')({
        bugsCollection,
        optionalSession: typeof optionalSession === 'function' ? optionalSession : (req, res, next) => next(),
    });
    app.use('/api/bugs', bugsRouter);

    async function getSessionUserFromAuth(req) {
        if (!usersCollection || !req.authUser) return null;
        let user = null;
        if (req.authUser._id && ObjectId.isValid(req.authUser._id)) {
            try { user = await usersCollection.findOne({ _id: new ObjectId(req.authUser._id) }); } catch (e) {}
        }
        if (!user && req.authUser.id && ObjectId.isValid(req.authUser.id)) {
            try { user = await usersCollection.findOne({ _id: new ObjectId(req.authUser.id) }); } catch (e) {}
        }
        if (!user && req.authUser.username) {
            try {
                const rawUsername = String(req.authUser.username).trim();
                user = await usersCollection.findOne({
                    $or: [
                        { username: rawUsername },
                        { usernameLower: rawUsername.toLowerCase() }
                    ]
                });
            } catch (e) {}
        }
        return user;
    }

    // ── QUESTS API ENDPOINTS ──────────────────────────────────────────────
    app.get('/api/quests', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const now = new Date();
            const quests = DEFAULT_QUEST_DEFINITIONS.map((q) => {
                const period = profile.quests[questPeriodType(q.type)];
                const currentVal = Number(period.progress[q.metric]) || 0;
                const isCompleted = currentVal >= q.target;
                const isClaimed = period.claimedIds.includes(q.questId);
                return {
                    ...q,
                    currentProgress: Math.min(currentVal, q.target),
                    isCompleted,
                    isClaimed,
                    canClaim: isCompleted && !isClaimed,
                    resetsAt: questPeriodResetsAt(q.type, now),
                };
            });

            return res.json({ ok: true, quests });
        } catch (err) {
            console.error('Quests error:', err);
            return res.status(500).json({ error: 'Failed to load quests.' });
        }
    });

    app.post('/api/quests/claim', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const { questId } = req.body;
            const questDef = DEFAULT_QUEST_DEFINITIONS.find((q) => q.questId === questId);
            if (!questDef) return res.status(404).json({ error: 'Quest not found.' });

            const periodType = questPeriodType(questDef.type);
            const period = profile.quests[periodType];
            if (period.claimedIds.includes(questId)) {
                return res.status(400).json({ error: 'Quest reward already claimed.' });
            }
            const currentVal = Number(period.progress[questDef.metric]) || 0;
            if (currentVal < questDef.target) {
                return res.status(400).json({ error: 'Quest objective not completed yet.' });
            }

            // One atomic write: only for the period that earned it, and only if not yet claimed in it,
            // so two claims at once pay once and a claim never wipes progress counted meanwhile.
            const rewards = questDef.rewards || {};
            const claimResult = await usersCollection.updateOne(
                {
                    _id: user._id,
                    [`profile.quests.${periodType}.key`]: period.key,
                    [`profile.quests.${periodType}.claimedIds`]: { $ne: questId },
                },
                {
                    $addToSet: { [`profile.quests.${periodType}.claimedIds`]: questId },
                    $inc: { 'profile.ryo': Number(rewards.ryo) || 0 },
                    $set: { updatedAt: new Date() },
                }
            );
            if (!claimResult.matchedCount) {
                return res.status(409).json({ error: 'This quest was already claimed or has reset. Refresh and try again.' });
            }
            const refreshed = await usersCollection.findOne({ _id: user._id }, { projection: { 'profile.ryo': 1 } });
            profile.ryo = Number(refreshed?.profile?.ryo) || 0;

            return res.json({
                ok: true,
                message: `Claimed ${questDef.title} reward!`,
                rewards: questDef.rewards,
                ryo: profile.ryo,
            });
        } catch (err) {
            console.error('Quest claim error:', err);
            return res.status(500).json({ error: 'Failed to claim quest.' });
        }
    });

    // ── ACHIEVEMENTS API ENDPOINTS ───────────────────────────────────────
    app.get('/api/achievements', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const claimedMap = profile.achievements.claimedTiers || {};

            const achievements = DEFAULT_ACHIEVEMENT_DEFINITIONS.map((ach) => {
                let metricVal = 0;
                if (ach.metric === 'rankedWins') metricVal = profile.ladder.wins || 0;
                else if (ach.metric === 'highestStreak') metricVal = profile.ladder.highestStreak || profile.ladder.streak || 0;
                else if (ach.metric === 'level') metricVal = profile.ladder.level || 1;
                else if (ach.metric === 'unlockedCount') metricVal = (Array.isArray(profile.missions.unlockedCharacterIds) ? profile.missions.unlockedCharacterIds.length : 0);

                const claimedSet = new Set(Array.isArray(claimedMap[ach.id]) ? claimedMap[ach.id] : []);

                const tiers = ach.tiers.map((t) => {
                    const isCompleted = metricVal >= t.target;
                    const isClaimed = claimedSet.has(t.tier);
                    return {
                        ...t,
                        currentProgress: Math.min(metricVal, t.target),
                        isCompleted,
                        isClaimed,
                        canClaim: isCompleted && !isClaimed
                    };
                });

                return {
                    ...ach,
                    currentValue: metricVal,
                    tiers
                };
            });

            return res.json({ ok: true, achievements });
        } catch (err) {
            console.error('Achievements error:', err);
            return res.status(500).json({ error: 'Failed to load achievements.' });
        }
    });

    app.post('/api/achievements/claim', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const { achievementId, tier } = req.body;
            const achDef = DEFAULT_ACHIEVEMENT_DEFINITIONS.find((a) => a.id === achievementId);
            if (!achDef) return res.status(404).json({ error: 'Achievement not found.' });

            const tierDef = achDef.tiers.find((t) => t.tier === Number(tier));
            if (!tierDef) return res.status(404).json({ error: 'Achievement tier not found.' });

            const claimedMap = profile.achievements.claimedTiers || {};
            const claimedSet = new Set(Array.isArray(claimedMap[achievementId]) ? claimedMap[achievementId] : []);

            if (claimedSet.has(tierDef.tier)) {
                return res.status(400).json({ error: 'Tier reward already claimed.' });
            }

            let metricVal = 0;
            if (achDef.metric === 'rankedWins') metricVal = profile.ladder.wins || 0;
            else if (achDef.metric === 'highestStreak') metricVal = profile.ladder.highestStreak || profile.ladder.streak || 0;
            else if (achDef.metric === 'level') metricVal = profile.ladder.level || 1;
            else if (achDef.metric === 'unlockedCount') metricVal = (Array.isArray(profile.missions.unlockedCharacterIds) ? profile.missions.unlockedCharacterIds.length : 0);

            if (metricVal < tierDef.target) {
                return res.status(400).json({ error: 'Achievement tier objective not completed.' });
            }

            claimedSet.add(tierDef.tier);
            claimedMap[achievementId] = Array.from(claimedSet);
            profile.achievements.claimedTiers = claimedMap;

            const rewards = tierDef.rewards || {};
            profile.ryo = (Number(profile.ryo) || 0) + (Number(rewards.ryo) || 0);

            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        'profile.achievements.claimedTiers': profile.achievements.claimedTiers,
                        'profile.ryo': profile.ryo,
                        updatedAt: new Date()
                    }
                }
            );

            return res.json({
                ok: true,
                message: `Claimed ${achDef.title} (Tier ${tierDef.tier}) reward!`,
                rewards: tierDef.rewards,
                ryo: profile.ryo,
            });
        } catch (err) {
            console.error('Achievement claim error:', err);
            return res.status(500).json({ error: 'Failed to claim achievement.' });
        }
    });

    // ── DAILY LOGIN REWARDS API ENDPOINTS ────────────────────────────────
    app.get('/api/login-rewards', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const loginState = profile.loginRewards;
            const todayStr = new Date().toISOString().slice(0, 10);
            const canClaimToday = loginState.lastClaimDate !== todayStr;
            const currentDayIndex = (loginState.streakCount % 7) + 1;

            return res.json({
                ok: true,
                calendar: DAILY_LOGIN_CALENDAR_REWARDS,
                streakCount: loginState.streakCount,
                currentDayIndex,
                lastClaimDate: loginState.lastClaimDate,
                canClaimToday
            });
        } catch (err) {
            console.error('Login rewards error:', err);
            return res.status(500).json({ error: 'Failed to load login rewards.' });
        }
    });

    app.post('/api/login-rewards/claim', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const todayStr = new Date().toISOString().slice(0, 10);
            if (profile.loginRewards.lastClaimDate === todayStr) {
                return res.status(400).json({ error: 'Daily reward already claimed today. Check back tomorrow!' });
            }

            const currentDay = (profile.loginRewards.streakCount % 7) + 1;
            const rewardConfig = DAILY_LOGIN_CALENDAR_REWARDS[currentDay - 1] || DAILY_LOGIN_CALENDAR_REWARDS[0];

            profile.loginRewards.streakCount += 1;
            profile.loginRewards.totalClaims += 1;
            profile.loginRewards.lastClaimDate = todayStr;

            profile.ryo = (Number(profile.ryo) || 0) + (Number(rewardConfig.rewards.ryo) || 0);

            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        'profile.loginRewards': profile.loginRewards,
                        'profile.ryo': profile.ryo,
                        updatedAt: new Date()
                    }
                }
            );

            return res.json({
                ok: true,
                message: `Day ${currentDay} Login Reward Claimed!`,
                claimedDay: currentDay,
                rewards: rewardConfig.rewards,
                ryo: profile.ryo,
            });
        } catch (err) {
            console.error('Login reward claim error:', err);
            return res.status(500).json({ error: 'Failed to claim login reward.' });
        }
    });

    // ── PROMO CODE REDEMPTION API ENDPOINT ────────────────────────────────
    app.post('/api/promo-codes/redeem', requireSession, async (req, res) => {
        try {
            const user = await getSessionUserFromAuth(req);
            if (!user) return res.status(401).json({ error: 'Unauthorized.' });
            const profile = normalizeUserProfile(user);

            const inputCode = String(req.body?.code || '').trim().toUpperCase();
            if (!inputCode) return res.status(400).json({ error: 'Please enter a promo code.' });

            const redeemedSet = new Set((profile.redeemedCodes || []).map((c) => String(c).toUpperCase()));
            if (redeemedSet.has(inputCode)) {
                return res.status(400).json({ error: 'You have already redeemed this code.' });
            }

            let promoDoc = null;
            if (promoCodesCollection) {
                promoDoc = await promoCodesCollection.findOne({ code: inputCode });
            }

            if (!promoDoc) {
                const DEFAULT_CODES = {
                    'WELCOME2026': { ryo: 500, active: true },
                    'SHINOBI777': { ryo: 777, active: true }
                };
                if (DEFAULT_CODES[inputCode]) {
                    promoDoc = { code: inputCode, ...DEFAULT_CODES[inputCode] };
                }
            }

            if (!promoDoc || promoDoc.active === false) {
                return res.status(404).json({ error: 'Invalid or expired promo code.' });
            }

            if (promoDoc.expiresAt && new Date(promoDoc.expiresAt) < new Date()) {
                return res.status(400).json({ error: 'This promo code has expired.' });
            }

            if (promoDoc.maxRedemptions && Number(promoDoc.timesRedeemed || 0) >= Number(promoDoc.maxRedemptions)) {
                return res.status(400).json({ error: 'This promo code has reached maximum redemption limit.' });
            }

            const rewards = { ryo: Math.max(0, Number(promoDoc.rewards?.ryo ?? promoDoc.ryo) || 0) };

            redeemedSet.add(inputCode);
            profile.redeemedCodes = Array.from(redeemedSet);

            profile.ryo = (Number(profile.ryo) || 0) + (Number(rewards.ryo) || 0);

            if (promoCodesCollection && promoDoc._id) {
                await promoCodesCollection.updateOne(
                    { _id: promoDoc._id },
                    { $inc: { timesRedeemed: 1 } }
                );
            }

            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        'profile.redeemedCodes': profile.redeemedCodes,
                        'profile.ryo': profile.ryo,
                        updatedAt: new Date()
                    }
                }
            );

            return res.json({
                ok: true,
                message: `Code ${inputCode} redeemed successfully!`,
                rewards,
                ryo: profile.ryo,
            });
        } catch (err) {
            console.error('Promo code redeem error:', err);
            return res.status(500).json({ error: 'Failed to redeem promo code.' });
        }
    });

    cosmeticsService = require('./services/cosmeticsService.js')({
        appStateCollection
    });

    const adminRouter = require('./routes/admin.js')({
        requireSession,
        appStateCollection,
        usersCollection,
        bugsCollection,
        promoCodesCollection,
        characterRankAccess,
        charactersData,
        getCharactersData: () => charactersData,
        saveCharacters,
        updateCharacters,
        characterHistory,
        characterArtStore,
        CharacterArtError,
        getRosterVersion: () => rosterVersions.version,
        serializeCharactersDataFile,
        latestReleasesUpdateSchema,
        maintenanceModeUpdateSchema,
        MAINTENANCE_MODE_STATE_KEY,
        getMaintenanceModeState,
        invalidateMaintenanceModeCache,
        matchesCollection,
        teamSchema,
        userToMatch,
        insertMatchActive: typeof insertMatchActive !== 'undefined' ? insertMatchActive : undefined,
        serializeNewsPost,
        newsPostsCollection,
        normalizeNewsBlocks,
        normalizeNewsParagraphs,
        normalizeNewsChanges,
        normalizeUserProfile,
        serializeAdminUserDocument,
        assertTeamCanBeUsed,
        removeQueuedEntry,
        buildTrainingDummyMatch,
        buildMatchPayloadForUser,
        getTurnDurationMsForUser,
        makeEmptyPendingTurn,
        TRAINING_DUMMY_DISPLAY_NAME,
        cosmeticsService,
        inspectRemoteImage,
        getStoredMissionCatalog,
        saveMissionCatalog,
        presence,
        describePlayerActivity,
    });
    app.use('/api/admin', require('./routes/adminStatistics.js')({
        requireSession,
        statistics: createAdminStatistics({
            getUsers: () => usersCollection,
            getMatches: () => matchesCollection,
            getAppState: () => appStateCollection,
            getRoster: () => charactersData,
            presence,
            describeWhere: describePlayerActivity,
        }),
    }));
    app.use('/api/admin', require('./routes/adminSkins.js')({
        usersCollection,
        skinsService,
        inspectRemoteImage,
        requireSession,
        getCharacters: () => (Array.isArray(charactersData) ? charactersData : [])
            .filter((character) => character && character.characterId && !isRetiredCharacter(character))
            .map(localizeArtwork),
    }));
    app.use('/api/admin', adminRouter);

    const characterService = {
        getCharacters: () => (typeof getCharactersData === 'function' ? getCharactersData() : charactersData),
        getCharacterCatalog: () => (typeof buildCharacterCatalog === 'function' ? buildCharacterCatalog() : [])
    };

    const characterPurchasesRouter = require('./routes/characterPurchases.js')({
        usersCollection,
        normalizeUserProfile,
        getMissionLockedCharacterIds,
        getStoredMissionCatalog,
        characterService,
        profileHasUnlockedCharacter,
        characterRankAccess,
        getCharacterAvailability,
        getCharacterPriceForMissionId,
        normalizeCharacterId,
        normalizeMissionState,
        normalizeMissionProgressEntry,
        requireSession,
    });
    app.use(characterPurchasesRouter);

    const shopRouter = require('./routes/shop.js')({
        usersCollection,
        normalizeUserProfile,
        cosmeticsService,
        requireSession,
    });
    app.use(shopRouter);

    const blackMarketRouter = require('./routes/blackMarket.js')({
        usersCollection,
        skinsService,
        normalizeUserProfile,
        requireSession,
        getCharacterAccess: async (user, profile, characterId) => getCharacterAvailability({
            policies: await characterRankAccess.getPolicies(),
            user, profile, characterId,
            lockedCharacterIds: await getMissionLockedCharacterIds(),
        }),
        getCharacter: (characterId) => {
            const character = findRosterCharacter(characterId);
            return character && !isRetiredCharacter(character) ? localizeArtwork(character) : null;
        },
    });
    app.use(blackMarketRouter);

    app.use(require('./routes/referrals.js')({ referralService, requireSession, usersCollection }));

    const dailySpinRouter = require('./routes/dailySpin.js')({
        usersCollection,
        normalizeUserProfile,
        cosmeticsService,
        characterService,
        characterRankAccess,
        getCharacterAvailability,
        getMissionLockedCharacterIds,
        normalizeCharacterId,
        requireSession,
    });
    app.use(dailySpinRouter);

    const profileRouter = require('./routes/profile.js')({
        usersCollection,
        requireSession,
        normalizeUserProfile,
        serializeUserForClient,
        serializePublicUserProfile,
        avatarUpdateSchema,
        backgroundUpdateSchema,
        prepareAvatarUrl,
        validateBackgroundUrl,
        getExperienceRequiredForNextLevel,
        recalculatePlayerLadderStandings,
        cosmeticsService,
        findBattleBotPublicProfile,
    });
    app.use(profileRouter);

    app.use(require('./routes/mastery.js')({
        masteryService,
        requireSession,
        // Public profile pages work signed out; a signed-in staff viewer also sees staff-only characters.
        optionalSession: async (req, res, next) => {
            try {
                const token = req.cookies?.[SESSION_COOKIE_NAME];
                req.authUser = token ? await getSessionUserFromToken(token) : null;
            } catch (error) {
                req.authUser = null;
            }
            next();
        },
        getUsersCollection: () => usersCollection,
        getRoster: () => charactersData,
        getHiddenCharacterIds: getPlayerHiddenCharacterIds,
        localizeArtwork,
    }));

    clanWarsCollection = db.collection('clanWars');
    clanWarsRouter = require('./routes/clanWars.js')({
        clanWarsCollection,
        usersCollection,
        normalizeUserProfile,
        normalizeClanRankKey,
        getRoster: () => charactersData,
        getRosterCharacterId,
        addClanExperience,
        requireSession,
    });
    await clanWarsRouter.ensureIndexes();
    app.use(clanWarsRouter);

    towerRunsCollection = db.collection('tower_runs');
    await towerRunsCollection.createIndex({ runId: 1 }, { unique: true });
    await towerRunsCollection.createIndex({ username: 1, createdAt: -1 });
    towerRouter = require('./routes/tower.js')({
        requireSession,
        towerRunsCollection,
        usersCollection,
        getCharacters: () => charactersData,
        getPlayerHiddenCharacterIds,
        getMatchActive,
        buildTowerMatch,
        userToMatch,
        removeQueuedEntry,
    });
    app.use('/api/tower', towerRouter);
}

app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'favicon.ico')));

app.get(['/health', '/api/health'], (req, res) => {
    const isDbConnected = Boolean(mongoClient && mongoClient.topology && mongoClient.topology.isConnected());
    const activeMatchesCount = activeMatchesMap.size;
    const isHealthy = isDbConnected || process.env.NODE_ENV === 'test';
    return res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'ok' : 'degraded',
        uptime: Math.floor(process.uptime()),
        dbConnected: isDbConnected,
        activeMatches: activeMatchesCount,
        timestamp: new Date().toISOString(),
    });
});

app.get('/api/latest-releases', async (req, res) => {
    const releases = await getLatestCharacterReleases();
    return res.json({
        ok: true,
        releases,
    });
});





app.post('/api/characters/faces', requireSession, async (req, res) => {
    const lookupSchema = Joi.object({
        characterIds: Joi.array().items(Joi.string().trim().min(1).max(128)).max(3).required(),
    });
    const { error: validationError, value } = lookupSchema.validate(req.body || {});
    if (validationError) {
        return res.status(400).json({ error: 'characterIds are required.' });
    }

    const faceMap = buildCharacterFaceMap();

    return res.json({
        ok: true,
        faces: value.characterIds.map((characterId) => ({
            characterId,
            facePicture: faceMap.get(characterId) || '',
        })),
    });
});

const loginSchema = Joi.object({
    username: Joi.string().min(3).max(64).required(),
    password: Joi.string().min(8).max(128).required(),
});

const registerSchema = Joi.object({
    username: Joi.string().trim().min(3).max(64).required(),
    password: Joi.string().min(8).max(128).required(),
    confirmPassword: Joi.string().required(),
    email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(254).required(),
    // Refer-a-Friend: the code from the invitation link, if the player arrived through one.
    referralCode: Joi.string().trim().allow('').max(32).optional(),
});

const teamSchema = Joi.array()
    .items(Joi.number().integer().min(0))
    .length(3)
    .custom((team, helpers) =>
        teamHasDuplicateCharacters(team) ? helpers.error('array.unique') : team
    )
    .messages({
        'array.unique': 'Team characters must be unique.',
    });

const matchJoinSchema = Joi.object({
    team: teamSchema.required(),
    mode: Joi.string().valid('quick', 'ladder', 'private', 'war').default('quick'),
    targetUsername: Joi.string().trim().min(1).max(64).allow('').optional(),
    warSetId: Joi.string().trim().max(128).allow('').optional(),
});

const activityUpdateSchema = Joi.object({
    currentPage: Joi.string().trim().max(120).allow('').required(),
});

const latestReleasesUpdateSchema = Joi.object({
    releases: Joi.array()
        .length(3)
        .items(
            Joi.object({
                characterId: Joi.string().trim().max(128).allow('').required(),
            }).required()
        )
        .required(),
});

const maintenanceModeUpdateSchema = Joi.object({
    enabled: Joi.boolean().required(),
});

const avatarUpdateSchema = Joi.object({
    avatarUrl: Joi.string().trim().uri({ scheme: ['http', 'https'] }).max(2048).required(),
});

const backgroundUpdateSchema = Joi.object({
    selectionUrl: Joi.string().trim().allow('').uri({ scheme: ['http', 'https'] }).max(2048).required(),
    ingameUrl: Joi.string().trim().allow('').uri({ scheme: ['http', 'https'] }).max(2048).required(),
});

const clanCreateSchema = Joi.object({
    name: Joi.string().trim().min(3).max(35).required(),
    abbreviation: Joi.string().trim().min(2).max(4).required(),
    bio: Joi.string().allow('').max(1000).required(),
});

const clanUpdateSchema = Joi.object({
    name: Joi.string().trim().min(3).max(35).required(),
    abbreviation: Joi.string().trim().min(2).max(4).required(),
    bio: Joi.string().allow('').max(1000).required(),
});

const clanInviteSchema = Joi.object({
    username: Joi.string().trim().min(3).max(64).required(),
});

const clanRankNamesSchema = Joi.object({
    rankKey: Joi.string()
        .valid('clanLeader', 'leader', 'captain', 'lieutenant', 'member', 'trial')
        .required(),
    name: Joi.string().trim().min(1).max(40).required(),
    previousName: Joi.string().trim().allow('').max(40).required(),
});

const clanRankDeleteSchema = Joi.object({
    rankKey: Joi.string()
        .valid('clanLeader', 'leader', 'captain', 'lieutenant', 'member', 'trial')
        .required(),
    name: Joi.string().trim().min(1).max(40).required(),
});

const clanMemberRankSchema = Joi.object({
    username: Joi.string().trim().min(1).max(64).required(),
    rankKey: Joi.string()
        .valid('clanLeader', 'leader', 'captain', 'lieutenant', 'member', 'trial')
        .required(),
    customRankName: Joi.string().allow('').max(40).required(),
});




// Save preferred team
app.post('/api/team/save', requireSession, async (req, res) => {
    const { error: validationError, value } = teamSchema.validate(req.body?.team);
    if (validationError) {
        return res.status(400).json({ error: 'Invalid team selection.' });
    }
    const user = await usersCollection.findOne({ username: req.authUser.username });
    if (!user) {
        return res.status(404).json({ error: 'User not found.' });
    }
    const profile = normalizeUserProfile(user);
    try {
        await assertTeamCanBeUsed(profile, value, user);
    } catch (error) {
        return res.status(403).json({ error: error.message || 'Character is locked.' });
    }
    await usersCollection.updateOne(
        { _id: user._id },
        {
            $set: {
                savedTeamIndices: value,
                profile,
            },
        }
    );
    return res.json({ ok: true });
});

// Quick matchmaking endpoints (demo/in-memory)
    app.post('/api/match/join', requireSession, async (req, res) => {
    try {
        const username = req.authUser.username;
        const { error: validationError, value } = matchJoinSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'Team selection required to join match.' });
        }
        const team = value.team;
        const mode = value.mode;
        let targetUsername = typeof value.targetUsername === 'string' ? value.targetUsername.trim() : '';
        const warSetId = mode === 'war' && typeof value.warSetId === 'string' ? value.warSetId.trim() : '';
        if (mode === 'war' && (!warSetId || !clanWarsRouter)) {
            return res.status(400).json({ error: 'Choose a war set before starting a war battle.' });
        }
        if (mode === 'private') {
            if (!targetUsername) {
                return res.status(400).json({ error: 'Opponent username is required for a private game.' });
            }
            if (targetUsername.toLowerCase() === username.toLowerCase()) {
                return res.status(400).json({ error: 'You cannot start a private game with yourself.' });
            }
        }

        // Already matched
        if (userToMatch.has(username)) {
            const { matchId, opponent } = userToMatch.get(username);
            const existing = await getMatchActive(matchId);
            if (!existing || existing.status === 'ended') {
                userToMatch.delete(username);
            } else {
            const hydratedTurn = await ensureMatchTurnData(existing);
            const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
            const hydratedPending = await ensurePendingTurnState(hydratedEcon);
            const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
            if (!hydrated || hydrated.status === 'ended') {
                userToMatch.delete(username);
            } else {
            scheduleBattleBotTurn(hydrated);
            const safePayload = buildMatchPayloadForUser(hydrated, username);
            return res.json({
                ok: true,
                matchFound: true,
                matchId,
                mode: existing.mode || 'quick',
                opponent,
                matchStartsAt: existing.matchStartsAt || existing.createdAt || null,
                matchReady:
                    !existing.matchStartsAt ||
                    new Date(existing.matchStartsAt).getTime() <= Date.now(),
                currentTurn: hydrated?.currentTurn || null,
                turnOrder: hydrated?.turnOrder || null,
                turnExpiresAt: hydrated?.turnExpiresAt || null,
                turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
                chakraPools: safePayload?.chakraPools || null,
                lastChakraGain: safePayload?.lastChakraGain || null,
                pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            });
            }
            }
        }

        // If already stored in DB from earlier pairing, surface it
        const existingMatch = await matchesCollection.findOne({
            'players.username': username,
            status: { $ne: 'ended' },
        });
        if (existingMatch) {
            const hydratedTurn = await ensureMatchTurnData(existingMatch);
            const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
            const hydratedPending = await ensurePendingTurnState(hydratedEcon);
            const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
            if (!hydrated || hydrated.status === 'ended') {
                return res.json({ ok: true, matchFound: false });
            }
            const opponentEntry = hydrated.players.find((p) => p.username !== username);
            const opponent = opponentEntry ? getPlayerDisplayName(opponentEntry) : null;
            userToMatch.set(username, { matchId: hydrated.matchId, opponent });
            scheduleBattleBotTurn(hydrated);
            const safePayload = buildMatchPayloadForUser(hydrated, username);
            return res.json({
                ok: true,
                matchFound: true,
                matchId: hydrated.matchId,
                mode: hydrated.mode || 'quick',
                opponent,
                matchStartsAt: hydrated.matchStartsAt || hydrated.createdAt || null,
                matchReady:
                    !hydrated.matchStartsAt ||
                    new Date(hydrated.matchStartsAt).getTime() <= Date.now(),
                currentTurn: hydrated.currentTurn || null,
                turnOrder: hydrated.turnOrder || null,
                turnExpiresAt: hydrated.turnExpiresAt || null,
                turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
                chakraPools: safePayload?.chakraPools || null,
                lastChakraGain: safePayload?.lastChakraGain || null,
                pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            });
        }

        const user = await usersCollection.findOne({ username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }
        const profile = normalizeUserProfile(user);
        try {
            await assertTeamCanBeUsed(profile, team, user);
        } catch (error) {
            return res.status(403).json({ error: error.message || 'Character is locked.' });
        }

        // Jonin+ early access characters (access was checked above) play in quick and private
        // battles only, so early access never touches a ladder ranking or a clan war.
        const earlyAccessIds = await getEarlyAccessCharacterIds();
        const earlyAccessRefusal = earlyAccessModeRefusal(team, mode, earlyAccessIds);
        if (earlyAccessRefusal) {
            return res.status(403).json({ error: earlyAccessRefusal });
        }

        // Characters hidden from players: admins may test them in quick battles; otherwise staff
        // use them only in private games against other staff (see canFieldHiddenCharacter).
        const staffOnlyIds = new Set([...(await getPlayerHiddenCharacterIds())].filter((id) => !earlyAccessIds.has(id)));
        const hiddenInTeam = findPlayerHiddenCharacterInTeam(team, staffOnlyIds);
        if (hiddenInTeam) {
            const hiddenName = hiddenInTeam.name || hiddenInTeam.characterId;
            let opponentRole = null;
            if (mode === 'private' && targetUsername) {
                const opponent = await usersCollection.findOne(
                    { $or: [{ username: targetUsername }, { usernameLower: targetUsername.toLowerCase() }] },
                    { projection: { role: 1 } });
                opponentRole = opponent?.role || null;
            }
            if (!canFieldHiddenCharacter({ role: user.role, mode, opponentRole })) {
                return res.status(403).json({
                    error: `${hiddenName} is hidden from players, so only admins can use them in quick battles, and staff in private games against other staff.`,
                });
            }
        }

        // War battles pair like private games, but only with the other player
        // in the same war set, and only with a team the war's rules allow.
        let warBattle = null;
        if (mode === 'war') {
            try {
                warBattle = await clanWarsRouter.prepareWarBattle({ username, setId: warSetId, team });
            } catch (error) {
                return res.status(error.status || 500).json({
                    error: error.message || 'Unable to start the war battle.',
                    violations: error.violations || [],
                });
            }
            targetUsername = warBattle.opponent;
        }

        // Try to pair with waiting opponent
        const queueFlags = {
            fieldsHiddenCharacter: Boolean(hiddenInTeam),
            isStaff: STAFF_ROLE_NAMES.includes(String(user.role || '').trim().toLowerCase()),
        };
        const opponent = mode === 'private' || mode === 'war'
            ? dequeuePrivateOpponent(username, targetUsername, warSetId)
            : dequeueOpponent(username, mode, queueFlags);
        if (opponent) {
            const aliveLookup = {
                [username]: Array.isArray(team) ? team.length : 3,
                [opponent.username]: Array.isArray(opponent.team) ? opponent.team.length : 3,
            };
            const {
                matchId,
                matchStartsAt,
                turnOrder,
                currentTurn,
                chakraPools,
                economy,
                pendingTurns,
                turnExpiresAt,
            } =
                buildMatch([username, opponent.username], aliveLookup);
            const playerDocs = [
                { username, team, aliveCount: aliveLookup[username] },
                { username: opponent.username, team: opponent.team, aliveCount: aliveLookup[opponent.username] },
            ];
            const board = battleLogic.buildInitialBoard(playerDocs, charactersData);
            const warFields = warBattle
                ? {
                      warId: warBattle.warId,
                      warSetId: warBattle.setId,
                      warTeams: {
                          [username]: warBattle.characterIds,
                          [opponent.username]: opponent.warCharacterIds || [],
                      },
                  }
                : {};
            await insertMatchActive({
                matchId,
                mode,
                status: 'active',
                createdAt: new Date(),
                matchStartsAt,
                chakraPools,
                economy,
                pendingTurns,
                currentTurn,
                turnOrder,
                turnExpiresAt,
                board,
                players: playerDocs,
                ...warFields,
            });
            const createdMatch = {
                matchId,
                mode,
                status: 'active',
                createdAt: new Date(),
                matchStartsAt,
                chakraPools,
                economy,
                pendingTurns,
                currentTurn,
                turnOrder,
                turnExpiresAt,
                board,
                players: playerDocs,
                ...warFields,
            };
            scheduleBattleBotTurn(createdMatch);
            const opponentName = opponent.username;
            return res.json({
                ok: true,
                matchFound: true,
                matchId,
                mode,
                opponent: opponentName,
                matchStartsAt,
                matchReady: new Date(matchStartsAt).getTime() <= Date.now(),
                currentTurn,
                turnOrder,
                turnExpiresAt,
                turnDurationMs: getTurnDurationMsForUser({ players: playerDocs, board }, currentTurn),
                pendingTurn: makeEmptyPendingTurn(),
            });
        }

        const queuedBotMatch = await maybeCreateBattleBotMatch({
            username,
            mode,
            userProfile: profile,
        });
        if (queuedBotMatch) {
            scheduleBattleBotTurn(queuedBotMatch);
            const safePayload = buildMatchPayloadForUser(queuedBotMatch, username);
            return res.json({
                ok: true,
                matchFound: true,
                matchId: queuedBotMatch.matchId,
                mode: queuedBotMatch.mode || mode,
                opponent: getPlayerDisplayName(getBattleBotPlayer(queuedBotMatch)),
                elite: isEliteEncounterMatch(queuedBotMatch),
                matchStartsAt: queuedBotMatch.matchStartsAt || queuedBotMatch.createdAt || null,
                matchReady:
                    !queuedBotMatch.matchStartsAt ||
                    new Date(queuedBotMatch.matchStartsAt).getTime() <= Date.now(),
                currentTurn: queuedBotMatch.currentTurn || null,
                turnOrder: queuedBotMatch.turnOrder || null,
                turnExpiresAt: queuedBotMatch.turnExpiresAt || null,
                turnDurationMs: getTurnDurationMsForUser(queuedBotMatch, queuedBotMatch?.currentTurn),
                chakraPools: safePayload?.chakraPools || null,
                lastChakraGain: safePayload?.lastChakraGain || null,
                pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            });
        }

        // Otherwise enqueue
        enqueuePlayer({
            username,
            team,
            mode,
            targetUsername,
            warSetId: warBattle?.setId || '',
            warCharacterIds: warBattle?.characterIds || [],
            queuedAt: new Date(),
            allowBattleBot: Boolean(profile.matchmaking?.battleBotEnabled),
            battleBotWaitMs: pickBattleBotQueueWaitMs(),
            ladderLevel: Number(profile.ladder?.level) || 1,
            ...queueFlags,
        });
        scheduleBattleBotQueueCheck({
            username,
            mode,
            userProfile: profile,
        });
        return res.json({ ok: true, queued: true, mode });
    } catch (error) {
        console.error('Matchmaking error:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});


app.get('/api/match/status', requireSession, async (req, res) => {
    try {
        const username = req.authUser.username;
        const user = await usersCollection.findOne(
            { username },
            { projection: { _id: 1, username: 1, createdAt: 1, profile: 1 } }
        );
        const normalizedProfile = user ? normalizeUserProfile(user) : null;
        const mapping = userToMatch.get(username);
        if (mapping) {
            const match = await getMatchActive(mapping.matchId);
            if (!match || match.status === 'ended') {
                userToMatch.delete(username);
                return res.json({ ok: true, matchFound: false });
            }
            const hydratedTurn = await ensureMatchTurnData(match);
            const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
            const hydratedPending = await ensurePendingTurnState(hydratedEcon);
            const hydratedBoard = await ensureBoardState(hydratedPending);
            const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
            if (!hydrated || hydrated.status === 'ended') {
                userToMatch.delete(username);
                return res.json({ ok: true, matchFound: false });
            }
            scheduleBattleBotTurn(hydrated);
            const safePayload = buildMatchPayloadForUser(hydrated, username);
            return res.json({
                ok: true,
                matchFound: true,
                matchId: mapping.matchId,
                mode: hydrated.mode || 'quick',
                opponent: mapping.opponent,
                elite: isEliteEncounterMatch(hydrated),
                matchStartsAt: hydrated.matchStartsAt || hydrated.createdAt || null,
                matchReady:
                    !hydrated.matchStartsAt ||
                    new Date(hydrated.matchStartsAt).getTime() <= Date.now(),
                currentTurn: hydrated?.currentTurn || null,
                turnOrder: hydrated?.turnOrder || null,
                turnExpiresAt: hydrated?.turnExpiresAt || null,
                turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
                board: safePayload?.board || null,
                chakraPools: safePayload?.chakraPools || null,
                lastChakraGain: safePayload?.lastChakraGain || null,
                pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            });
        }

        const queuedEntry = findQueuedEntry(username);
        const botMatch = await maybeCreateBattleBotMatch({
            username,
            mode: queuedEntry?.mode || 'quick',
            userProfile: normalizedProfile,
        });
        if (botMatch) {
            scheduleBattleBotTurn(botMatch);
            const safePayload = buildMatchPayloadForUser(botMatch, username);
            return res.json({
                ok: true,
                matchFound: true,
                matchId: botMatch.matchId,
                mode: botMatch.mode || 'quick',
                opponent: getPlayerDisplayName(getBattleBotPlayer(botMatch)),
                elite: isEliteEncounterMatch(botMatch),
                matchStartsAt: botMatch.matchStartsAt || botMatch.createdAt || null,
                matchReady:
                    !botMatch.matchStartsAt ||
                    new Date(botMatch.matchStartsAt).getTime() <= Date.now(),
                currentTurn: botMatch.currentTurn || null,
                turnOrder: botMatch.turnOrder || null,
                turnExpiresAt: botMatch.turnExpiresAt || null,
                turnDurationMs: getTurnDurationMsForUser(botMatch, botMatch?.currentTurn),
                chakraPools: safePayload?.chakraPools || null,
                lastChakraGain: safePayload?.lastChakraGain || null,
                pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            });
        }
        if (queuedEntry?.entry) {
            scheduleBattleBotQueueCheck({
                username,
                mode: queuedEntry.mode || 'quick',
                userProfile: normalizedProfile,
            });
        }

        // Fallback: lookup persisted match
        const match = await matchesCollection.findOne({
            'players.username': username,
            status: { $ne: 'ended' },
        });
        if (!match) {
            return res.json({ ok: true, matchFound: false });
        }
        const hydratedTurn = await ensureMatchTurnData(match);
        const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
        const hydratedPending = await ensurePendingTurnState(hydratedEcon);
        const hydratedBoard = await ensureBoardState(hydratedPending);
        const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
        if (!hydrated || hydrated.status === 'ended') {
            return res.json({ ok: true, matchFound: false });
        }
        const opponentEntry = hydrated.players.find((p) => p.username !== username);
        const opponent = opponentEntry ? getPlayerDisplayName(opponentEntry) : null;
        userToMatch.set(username, { matchId: hydrated.matchId, opponent });
        scheduleBattleBotTurn(hydrated);
        const safePayload = buildMatchPayloadForUser(hydrated, username);
        return res.json({
            ok: true,
            matchFound: true,
            matchId: hydrated.matchId,
            mode: hydrated.mode || 'quick',
            opponent,
            matchStartsAt: hydrated.matchStartsAt || hydrated.createdAt || null,
            matchReady:
                !hydrated.matchStartsAt ||
                new Date(hydrated.matchStartsAt).getTime() <= Date.now(),
            currentTurn: hydrated.currentTurn || null,
            turnOrder: hydrated.turnOrder || null,
            turnExpiresAt: hydrated.turnExpiresAt || null,
            turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
            board: safePayload?.board || null,
            chakraPools: safePayload?.chakraPools || null,
            lastChakraGain: safePayload?.lastChakraGain || null,
            pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
        });
    } catch (error) {
        console.error('Match status error:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

app.post('/api/match/cancel', requireSession, (req, res) => {
    const username = req.authUser.username;
    // If already matched, do not allow cancelling
    if (userToMatch.has(username)) {
        return res.json({ ok: false, message: 'Match already found.' });
    }
    removeQueuedEntry(username);
    // Do not remove from existing matches here; only queue
    return res.json({ ok: true, cancelled: true });
});

app.get('/api/match/:matchId', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const match = await getMatchActive(matchId);
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydratedBoard = await ensureBoardState(hydratedPending);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const playerEntry = hydrated.players.find((p) => p.username === req.authUser.username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (String(req.query?.resetPendingExchange || '') === '1') {
        const reset = resetPendingChakraExchanges({
            match: hydrated,
            username: req.authUser.username,
        });
        if (reset) {
            await persistMatchState(hydrated, {
                chakraPools: hydrated.chakraPools,
                pendingTurns: hydrated.pendingTurns,
            });
            await broadcastMatchState(hydrated);
        }
    }
    scheduleBattleBotTurn(hydrated);
    return res.json(buildMatchPayloadForUser(hydrated, req.authUser.username));
});

app.post('/api/match/:matchId/surrender', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const username = req.authUser.username;
    const playerEntry = match.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (match.status === 'ended') {
        return res.json({
            ok: true,
            mode: match.mode || 'quick',
            status: 'ended',
            winner: match.winner || null,
            surrenderedBy: match.surrenderedBy || null,
            endReason: match.endReason || null,
            endedAt: match.endedAt || null,
            ladderResult: match.ladderResults?.[username] || null,
            missionResult: match.missionResults?.[username] || null,
            masteryResult: match.masteryResults?.[username] || null,
        });
    }
    const opponentEntry = match.players.find((p) => p.username !== username);
    const endedAt = new Date();
    // Recorded before rewards are paid, so the player who left earns no Character Mastery XP.
    match.surrenderedBy = username;
    match.endReason = 'surrender';
    const ladderResults = await applyMatchCompletionRewards(
        match,
        opponentEntry ? opponentEntry.username : null,
        endedAt
    );
    await updateMatchActive(matchId,
        {
            $set: {
                mode: match.mode || 'quick',
                status: 'ended',
                winner: opponentEntry ? opponentEntry.username : null,
                surrenderedBy: username,
                endReason: 'surrender',
                endedAt,
                currentTurn: null,
                turnExpiresAt: null,
                ladderResults: ladderResults || null,
                missionResults: match.missionResults || null,
                masteryResults: match.masteryResults || null,
            },
        }
    );
    quickMatches.delete(matchId);
    (match.players || []).forEach((player) => userToMatch.delete(player.username));
    await broadcastMatchState(matchId);
    return res.json({
        ok: true,
        mode: match.mode || 'quick',
        status: 'ended',
        surrenderedBy: username,
        winner: opponentEntry ? opponentEntry.username : null,
        endReason: 'surrender',
        endedAt,
        ladderResult: ladderResults?.[username] || null,
        missionResult: match.missionResults?.[username] || null,
        masteryResult: match.masteryResults?.[username] || null,
    });
});

app.post('/api/match/:matchId/turn/end', requireSession, async (req, res) => {
    try {
        const { matchId } = req.params;
        const match = await getMatchActive(matchId);
        if (!match) {
            return res.status(404).json({ error: 'Match not found.' });
        }
        const hydratedTurn = await ensureMatchTurnData(match);
        const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
        const hydratedPending = await ensurePendingTurnState(hydratedEcon);
        const hydratedBoard = await ensureBoardState(hydratedPending);
        const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
        if (!hydrated) {
            return res.status(404).json({ error: 'Match not found.' });
        }
        if (hydrated.status === 'ended') {
            await broadcastMatchState(hydrated);
            return res.status(409).json({ error: 'Match already ended.' });
        }

        const username = req.authUser.username;
        if (hydrated.currentTurn !== username) {
            await broadcastMatchState(hydrated);
            return res.status(403).json({ error: 'Not your turn.' });
        }
        const pendingTurn = getPendingTurn(hydrated, username);
        if (hasPendingTurnStartChoice(pendingTurn)) {
            return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
        }
        if ((pendingTurn.unresolvedRandom || 0) > 0) {
            return res.status(400).json({ error: 'Resolve random chakra before ending turn.' });
        }

        const updated = await finalizeTurn(hydrated, username);
        await broadcastMatchState(updated || hydrated);
        scheduleBattleBotTurn(updated || hydrated);

        return res.json(buildMatchPayloadForUser(updated, username));
    } catch (error) {
        console.error('Failed to end turn:', error);
        return res.status(500).json({
            error: 'Failed to end turn.',
            details: String(error?.stack || error?.message || error),
        });
    }
});

app.post('/api/match/:matchId/skill/queue', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const actorSlot = Number.parseInt(req.body?.actorSlot, 10);
    const skillIndex = Number.parseInt(req.body?.skillIndex, 10);
    const targetSelection = req.body?.targetSelection;
    const classChoice = req.body?.classChoice;
    if (!Number.isInteger(actorSlot) || actorSlot < 0 || !Number.isInteger(skillIndex) || skillIndex < 0) {
        return res.status(400).json({ error: 'actorSlot and skillIndex are required.' });
    }
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydratedBoard = await ensureBoardState(hydratedPending);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }
    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }
    if (hasPendingTurnStartChoice(getPendingTurn(hydrated, username))) {
        return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
    }
    const options = battleLogic.computeTargetOptions({
        match: hydrated,
        actingUsername: username,
        actorSlot,
        skillIndex,
        characters: rosterForMatch(hydrated),
    });
    if (!options.targetType || options.mode === 'unknown') {
        return res.status(400).json({ error: 'Skill target could not be resolved.' });
    }
    if (!battleLogic.validateTargetSelection(options, targetSelection)) {
        return res.status(400).json({ error: 'Invalid target selection.' });
    }
    try {
        queueSkillForActorSlot({
            match: hydrated,
            username,
            actorSlot,
            skillIndex,
            targetSelection,
            classChoice,
        });
        await persistMatchState(hydrated, {
            chakraPools: hydrated.chakraPools,
            pendingTurns: hydrated.pendingTurns,
        });
        await broadcastMatchState(hydrated);
        const safePayload = buildMatchPayloadForUser(hydrated, username);
        return res.json({
            ok: true,
            chakraPools: safePayload?.chakraPools || null,
            pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            currentTurn: hydrated.currentTurn,
            turnExpiresAt: hydrated.turnExpiresAt,
            turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
        });
    } catch (error) {
        return res.status(400).json({ error: error.message || 'Failed to queue skill.' });
    }
});

app.post('/api/match/:matchId/turn/start-choice', requireSession, async (req, res) => {
    try {
        const { matchId } = req.params;
        const choiceKey =
            typeof req.body?.choiceKey === 'string' ? req.body.choiceKey.trim().toLowerCase() : '';
        if (!choiceKey) {
            return res.status(400).json({ error: 'choiceKey is required.' });
        }
        const match = await getMatchActive(matchId);
        if (!match) {
            return res.status(404).json({ error: 'Match not found.' });
        }
        const hydratedTurn = await ensureMatchTurnData(match);
        const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
        const hydratedPending = await ensurePendingTurnState(hydratedEcon);
        const hydratedBoard = await ensureBoardState(hydratedPending);
        const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
        if (!hydrated) {
            return res.status(404).json({ error: 'Match not found.' });
        }
        if (hydrated.status === 'ended') {
            return res.status(409).json({ error: 'Match already ended.' });
        }
        const username = req.authUser.username;
        if (hydrated.currentTurn !== username) {
            return res.status(403).json({ error: 'Not your turn.' });
        }
        const pendingTurn = getPendingTurn(hydrated, username);
        const prompt = pendingTurn.turnStartChoice;
        if (!hasPendingTurnStartChoice(pendingTurn) || !prompt) {
            return res.status(400).json({ error: 'No Doctor\'s Bag choice is pending.' });
        }
        const option = Array.isArray(prompt.options)
            ? prompt.options.find((entry) => entry?.key === choiceKey)
            : null;
        if (!option) {
            return res.status(400).json({ error: 'Invalid choice.' });
        }
        resolveTurnStartChoiceForUser({ match: hydrated, username, choiceKey });
        await persistMatchState(hydrated, {
            board: hydrated.board,
            players: hydrated.players,
            pendingTurns: hydrated.pendingTurns,
        });
        await broadcastMatchState(hydrated);
        scheduleBattleBotTurn(hydrated);
        return res.json(buildMatchPayloadForUser(hydrated, username));
    } catch (error) {
        console.error('Failed to resolve turn start choice:', error);
        return res.status(500).json({
            error: 'Failed to resolve turn start choice.',
        });
    }
});

app.post('/api/match/:matchId/skill/cancel', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const actorSlot = Number.parseInt(req.body?.actorSlot, 10);
    if (!Number.isInteger(actorSlot) || actorSlot < 0) {
        return res.status(400).json({ error: 'actorSlot is required.' });
    }
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }
    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }
    if (hasPendingTurnStartChoice(getPendingTurn(hydrated, username))) {
        return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
    }
    const changed = cancelQueuedSkillForActorSlot({ match: hydrated, username, actorSlot });
    if (changed) {
        await persistMatchState(hydrated, {
            chakraPools: hydrated.chakraPools,
            pendingTurns: hydrated.pendingTurns,
        });
        await broadcastMatchState(hydrated);
    }
    const safePayload = buildMatchPayloadForUser(hydrated, username);
    return res.json({
        ok: true,
        chakraPools: safePayload?.chakraPools || null,
        pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
        currentTurn: hydrated.currentTurn,
        turnExpiresAt: hydrated.turnExpiresAt,
        turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
    });
});

app.post('/api/match/:matchId/skill/reorder', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const actorSlots = Array.isArray(req.body?.actorSlots) ? req.body.actorSlots : [];
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }
    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }
    if (hasPendingTurnStartChoice(getPendingTurn(hydrated, username))) {
        return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
    }
    reorderQueuedSkills({ match: hydrated, username, actorSlots });
    await persistMatchState(hydrated, {
        pendingTurns: hydrated.pendingTurns,
    });
    await broadcastMatchState(hydrated);
    return res.json({
        ok: true,
        pendingTurn: getPendingTurn(hydrated, username),
        currentTurn: hydrated.currentTurn,
        turnExpiresAt: hydrated.turnExpiresAt,
        turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
    });
});

app.post('/api/match/:matchId/turn/random/adjust', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const chakraType = typeof req.body?.chakraType === 'string' ? req.body.chakraType.trim().toLowerCase() : '';
    const deltaRaw = Number.parseInt(req.body?.delta, 10);
    const delta = deltaRaw > 0 ? 1 : deltaRaw < 0 ? -1 : 0;
    if (!chakraTypes.includes(chakraType) || !delta) {
        return res.status(400).json({ error: 'chakraType and delta are required.' });
    }
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }
    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }
    if (hasPendingTurnStartChoice(getPendingTurn(hydrated, username))) {
        return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
    }
    try {
        adjustRandomAssignment({ match: hydrated, username, chakraType, delta });
        await persistMatchState(hydrated, {
            chakraPools: hydrated.chakraPools,
            pendingTurns: hydrated.pendingTurns,
        });
        await broadcastMatchState(hydrated);
        const safePayload = buildMatchPayloadForUser(hydrated, username);
        return res.json({
            ok: true,
            chakraPools: safePayload?.chakraPools || null,
            pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            currentTurn: hydrated.currentTurn,
            turnExpiresAt: hydrated.turnExpiresAt,
            turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
        });
    } catch (error) {
        return res.status(400).json({ error: error.message || 'Unable to adjust random chakra.' });
    }
});

app.post('/api/match/:matchId/chakra/exchange', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const chakraType = typeof req.body?.chakraType === 'string' ? req.body.chakraType.trim().toLowerCase() : '';
    const spendAssignments =
        req.body?.spendAssignments && typeof req.body.spendAssignments === 'object'
            ? req.body.spendAssignments
            : null;
    if (!chakraTypes.includes(chakraType)) {
        return res.status(400).json({ error: 'chakraType is required.' });
    }
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedPending);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }
    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }
    if (hasPendingTurnStartChoice(getPendingTurn(hydrated, username))) {
        return res.status(400).json({ error: 'Resolve the Doctor\'s Bag choice first.' });
    }
    try {
        exchangeChakra({
            match: hydrated,
            username,
            chakraType,
            cost: 5,
            spendAssignments,
        });
        await persistMatchState(hydrated, {
            chakraPools: hydrated.chakraPools,
            pendingTurns: hydrated.pendingTurns,
        });
        await broadcastMatchState(hydrated);
        const safePayload = buildMatchPayloadForUser(hydrated, username);
        return res.json({
            ok: true,
            chakraPools: safePayload?.chakraPools || null,
            pendingTurn: safePayload?.pendingTurn || makeEmptyPendingTurn(),
            currentTurn: hydrated.currentTurn,
            turnExpiresAt: hydrated.turnExpiresAt,
            turnDurationMs: getTurnDurationMsForUser(hydrated, hydrated?.currentTurn),
        });
    } catch (error) {
        return res.status(400).json({ error: error.message || 'Unable to exchange chakra.' });
    }
});

app.post('/api/match/:matchId/skill/targets', requireSession, async (req, res) => {
    const { matchId } = req.params;
    const actorSlot = Number.parseInt(req.body?.actorSlot, 10);
    const skillIndex = Number.parseInt(req.body?.skillIndex, 10);
    if (!Number.isInteger(actorSlot) || actorSlot < 0 || !Number.isInteger(skillIndex) || skillIndex < 0) {
        return res.status(400).json({ error: 'actorSlot and skillIndex are required.' });
    }
    const match = await getMatchActive(matchId);
    if (!match) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    const hydratedTurn = await ensureMatchTurnData(match);
    const hydratedEcon = await ensureMatchEconomy(hydratedTurn);
    const hydratedPending = await ensurePendingTurnState(hydratedEcon);
    const hydratedBoard = await ensureBoardState(hydratedPending);
    const hydrated = await autoAdvanceTurnIfExpired(hydratedBoard);
    if (!hydrated) {
        return res.status(404).json({ error: 'Match not found.' });
    }
    if (hydrated.status === 'ended') {
        return res.status(409).json({ error: 'Match already ended.' });
    }

    const username = req.authUser.username;
    const playerEntry = hydrated.players.find((p) => p.username === username);
    if (!playerEntry) {
        return res.status(403).json({ error: 'Not part of this match.' });
    }
    if (hydrated.currentTurn !== username) {
        return res.status(403).json({ error: 'Not your turn.' });
    }

    const options = battleLogic.computeTargetOptions({
        match: hydrated,
        actingUsername: username,
        actorSlot,
        skillIndex,
        characters: rosterForMatch(hydrated),
    });

    if (!options.targetType || options.mode === 'unknown') {
        return res.status(400).json({ error: 'Skill target could not be resolved.' });
    }

    return res.json({
        ok: true,
        targetType: options.targetType,
        mode: options.mode,
        targets: options.targets,
        currentTurn: hydrated.currentTurn,
        turnExpiresAt: hydrated.turnExpiresAt,
        pendingTurn: getPendingTurn(hydrated, username),
    });
});

app.post('/api/refresh', requireSession, async (req, res) => {
    try {
        const token = signSession(req.authUser);
        setSessionCookie(res, token);
        return res.json({ ok: true, user: req.authUser });
    } catch (error) {
        console.error('Refresh error:', error);
        return res.status(500).json({ error: 'Internal server error.' });
    }
});

app.get('/api/me', requireSession, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const user = await usersCollection.findOne({ username: req.authUser.username });
    if (!user) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }
    const normalizedProfile = normalizeUserProfile(user);
    normalizedProfile.activity.lastOnlineAt = new Date();
    // Only the activity time is written: saving the whole profile here could undo a Blood
    // purchase or a reward that landed between this read and this write.
    await usersCollection.updateOne(
        { _id: user._id },
        {
            $set: {
                'profile.activity.lastOnlineAt': normalizedProfile.activity.lastOnlineAt,
                ...(Array.isArray(user.savedTeamIndices) ? {} : { savedTeamIndices: [] }),
            },
        }
    );
    const hydratedUser = {
        ...user,
        profile: normalizedProfile,
        savedTeamIndices: Array.isArray(user.savedTeamIndices) ? user.savedTeamIndices : [],
    };
    res.json({ ok: true, user: serializeUserForClient(hydratedUser) });
});

app.post('/api/activity', requireSession, async (req, res) => {
    const { error: validationError, value } = activityUpdateSchema.validate(req.body || {});
    if (validationError) {
        return res.status(400).json({ error: 'Invalid activity payload.' });
    }
    const user = await usersCollection.findOne({ username: req.authUser.username });
    if (!user) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }
    const normalizedProfile = normalizeUserProfile(user);
    normalizedProfile.activity.lastOnlineAt = new Date();
    normalizedProfile.activity.currentPage = value.currentPage || '';
    presence.touch(req.authUser.username, { label: value.currentPage, referer: req.get('referer') || '', path: req.path });
    // Activity fields only (see /api/me).
    await usersCollection.updateOne(
        { _id: user._id },
        {
            $set: {
                'profile.activity.lastOnlineAt': normalizedProfile.activity.lastOnlineAt,
                'profile.activity.currentPage': normalizedProfile.activity.currentPage,
            },
        }
    );
    return res.json({
        ok: true,
        activity: normalizedProfile.activity,
    });
});



app.get('/api/news', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
        const token = req.cookies?.[SESSION_COOKIE_NAME];
        const viewer = token ? await getSessionUserFromToken(token).catch(() => null) : null;
        const query = canReadSupporterNews(viewer) ? {} : { supportersOnly: { $ne: true } };
        const posts = await newsPostsCollection
            .find(query, { sort: { createdAt: -1 } })
            .toArray();
        return res.json({
            ok: true,
            posts: posts.map(serializeNewsPost),
        });
    } catch (error) {
        console.error('News load error:', error);
        return res.status(500).json({ error: 'Unable to load news posts.' });
    }
});

// A mission is listed only when the viewer can see every character it rewards: each one is on
// the live roster, not retired, and not hidden from them in Character Access. Staff and early
// access supporters see the missions of characters still hidden from everyone else. A mission
// hidden in the Mission Editor is listed for staff only.
const filterMissionsForViewer = ({ missions, user = null, profile = null, policies = {}, lockedCharacterIds = new Set() }) => {
    const viewerIsStaff = STAFF_ROLE_NAMES.includes(String(user?.role || '').trim().toLowerCase());
    return (Array.isArray(missions) ? missions : []).filter((mission) =>
        (!mission.hidden || viewerIsStaff) &&
        getMissionRewardCharacterIds(mission).every((characterId) => {
            if (!findRosterCharacter(characterId)) return false;
            return !getCharacterAvailability({ policies, user, profile, characterId, lockedCharacterIds }).hidden;
        }));
};

app.get('/api/missions', async (req, res) => {
    try {
        let missionState = createDefaultMissionState();
        let authUser = null;
        let normalizedProfile = null;
        try {
            const token = req.cookies?.[SESSION_COOKIE_NAME];
            authUser = token ? await getSessionUserFromToken(token) : null;
            if (authUser) {
                normalizedProfile = normalizeUserProfile(authUser);
                missionState = normalizeMissionState(normalizedProfile.missions);
            }
        } catch (sessionError) {
            console.warn('Mission session lookup failed:', sessionError);
        }
        const missionCatalog = await getStoredMissionCatalog();
        const visibleMissions = filterMissionsForViewer({
            missions: missionCatalog,
            user: authUser,
            profile: normalizedProfile || {},
            policies: await characterRankAccess.getPolicies(),
            lockedCharacterIds: await getMissionLockedCharacterIds(),
        });
        const playerLevel = Number(normalizedProfile?.ladder?.level) || 1;
        const missions = visibleMissions.map((mission) => ({
            ...mission,
            unlock: getMissionUnlockState(missionCatalog, missionState, playerLevel, mission),
        }));
        const visibleProgress = Object.fromEntries(missions
            .filter((mission) => missionState.progressByMissionId[mission.missionId])
            .map((mission) => [mission.missionId, getProgressForMissionRevision(
                missionState.progressByMissionId[mission.missionId], mission
            )]));
        return res.json({
            ok: true,
            missions,
            missionProgressByMissionId: visibleProgress,
            unlockedCharacterIds: missionState.unlockedCharacterIds,
            playerLevel,
        });
    } catch (error) {
        console.error('Mission catalog load error:', error);
        return res.status(500).json({ error: 'Unable to load missions.' });
    }
});

app.get('/api/characters/catalog', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
        const token = req.cookies?.[SESSION_COOKIE_NAME];
        const authUser = token ? await getSessionUserFromToken(token) : null;
        const policies = await characterRankAccess.getPolicies();
        return res.json({
            ok: true,
            characters: characterCatalog.filter((character) =>
                !isRetiredCharacter(findRosterCharacter(character.characterId)) && !evaluateAccess({
                policies, characterId: character.characterId,
                role: authUser?.role, supporterTier: getSupporterTier(authUser), inheritedUnlocked: true,
            }).hidden),
        });
    } catch (error) {
        console.error('Character catalog load error:', error);
        return res.status(500).json({ error: 'Unable to load character catalog.' });
    }
});

app.get('/api/characters', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
        const token = req.cookies?.[SESSION_COOKIE_NAME];
        const authUser = token ? await getSessionUserFromToken(token) : null;
        const lockedCharacterIds = await getMissionLockedCharacterIds();
        const policies = await characterRankAccess.getPolicies();
        const profile = authUser ? normalizeUserProfile(authUser) : null;
        // The battle screen asks for its match's roster: a match keeps the character data it
        // started with, so skills read the same as the server plays them after a balance change.
        const requestedMatchId = typeof req.query?.matchId === 'string' ? req.query.matchId.trim().slice(0, 100) : '';
        const requestedMatch = requestedMatchId && matchesCollection ? await getMatchActive(requestedMatchId) : null;
        const matchRoster = requestedMatch && requestedMatch.status !== 'ended' ? rosterForMatch(requestedMatch) : null;
        const characterList = Array.isArray(matchRoster) ? matchRoster
            : Array.isArray(charactersData) ? charactersData : [];
        const missionCatalog = await getStoredMissionCatalog();
        // Skins: a battle draws its match's snapshot; the team-select screen asks (?skins=1) for the
        // player's own equipped skins. Other pages (Characters & Skills) always show the originals.
        let skinsByCharacterId = null;
        if (!matchRoster && profile && req.query?.skins === '1') {
            // Read the skins fresh: the session copy can be a few seconds old right after equipping.
            const fresh = await usersCollection.findOne({ username: authUser.username },
                { projection: { 'profile.equippedSkins': 1, 'profile.inventory.skins': 1 } }).catch(() => null);
            const freshProfile = fresh ? normalizeUserProfile(fresh) : profile;
            const equipped = freshProfile.equippedSkins || {};
            const owned = new Set(freshProfile.inventory?.skins || []);
            if (Object.keys(equipped).length) {
                const catalog = await skinsService.loadCatalog();
                skinsByCharacterId = {};
                catalog.forEach((skin) => {
                    if (skin && equipped[skin.characterId] === skin.id && owned.has(skin.id)) {
                        skinsByCharacterId[skin.characterId] = skinView(skin);
                    }
                });
            }
        }
        const drawn = characterList.map((character) => {
            const localized = localizeArtwork(character);
            const view = skinsByCharacterId?.[normalizeCharacterId(character?.characterId)];
            return view ? applySkinToCharacter(localized, view) : localized;
        });
        const displayRoster = matchRoster && authUser
            ? applyMatchSkinsToRoster(drawn, requestedMatch, authUser.username)
            : drawn;
        // Team select shows the player's Character Mastery: one query for the whole roster.
        let mastery = null;
        if (!matchRoster && authUser && req.query?.skins === '1') {
            mastery = await loadRosterMasteryForUser(authUser.username).catch((error) => {
                console.error('Character mastery roster load error:', error);
                return null;
            });
        }
        return res.json({
            ok: true,
            ryo: profile ? profile.ryo : 0,
            blood: profile ? profile.blood || 0 : 0,
            mastery,
            characters: characterList.map((character, index) => {
                const characterId = normalizeCharacterId(character?.characterId);
                const rewardMission = getMissionForRewardCharacterId(missionCatalog, characterId);
                const requiredMissionId = character.requiredMissionId || rewardMission?.missionId || null;
                const access = getCharacterAvailability({
                    policies, user: authUser, profile, characterId, lockedCharacterIds,
                });
                return {
                    ...displayRoster[index],
                    requiredMissionId,
                    unlocked: access.unlocked,
                    hidden: access.hidden,
                    earlyAccess: Boolean(access.earlyAccess && !access.hidden),
                    purchasePrice: requiredMissionId
                        ? getCharacterPriceForMissionId(requiredMissionId, missionCatalog)
                        : 1000,
                    // Sold for Blood in the Black Market instead of the Ryo shop.
                    blackMarketPrice: findBlackMarketCharacter(characterId)?.price ?? null,
                };
            }),
        });
    } catch (error) {
        console.error('Character roster load error:', error);
        return res.status(500).json({ error: 'Unable to load character data.' });
    }
});














app.get('/api/clans/:clanName/profile', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const requestedClanName = typeof req.params?.clanName === 'string' ? req.params.clanName.trim() : '';
    if (!requestedClanName || requestedClanName.length > 35) {
        return res.status(400).json({ error: 'Invalid clan name.' });
    }

    try {
        const clan = await buildPublicClanProfile(requestedClanName);
        if (!clan) {
            return res.status(404).json({ error: 'Clan not found.' });
        }
        clan.warRecord = clanWarsRouter ? await clanWarsRouter.getClanWarRecord(clan.name) : null;
        return res.json({
            ok: true,
            clan,
        });
    } catch (error) {
        console.error('Public clan profile error:', error);
        return res.status(500).json({ error: 'Unable to load clan.' });
    }
});

app.get('/api/leaderboards/sidebar', async (req, res) => {
    try {
        const leaderboards = await buildSidebarLeaderboards();
        return res.json({
            ok: true,
            leaderboards,
        });
    } catch (error) {
        console.error('Sidebar leaderboard error:', error);
        return res.status(500).json({ error: 'Unable to load leaderboards.' });
    }
});

app.post('/api/clan/avatar', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = avatarUpdateSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'A valid direct image URL is required.' });
        }

        await validateAvatarUrl(value.avatarUrl);
        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'manageAvatar')) {
            return res.status(403).json({ error: 'Your clan rank cannot manage the clan avatar.' });
        }

        const currentClanName = String(clan.name || '').trim().toLowerCase();
        const currentClanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const allUsers = await usersCollection
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const clanMembers = allUsers.filter((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }
            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            return currentClanAbbreviation && entryClanAbbreviation
                ? entryClanName === currentClanName && entryClanAbbreviation === currentClanAbbreviation
                : entryClanName === currentClanName;
        });

        await Promise.all(
            clanMembers.map(async (entry = {}) => {
                const entryProfile = normalizeUserProfile(entry);
                if (!entryProfile.clan) {
                    return;
                }
                entryProfile.clan = {
                    ...entryProfile.clan,
                    avatarUrl: value.avatarUrl,
                };
                await usersCollection.updateOne(
                    { _id: entry._id },
                    {
                        $set: {
                            profile: entryProfile,
                        },
                    }
                );
            })
        );

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        if (error instanceof Error) {
            return res.status(400).json({ error: error.message });
        }
        return res.status(500).json({ error: 'Unable to update clan avatar.' });
    }
});

app.post('/api/clan/create', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanCreateSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'Valid clan details are required.' });
        }

        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        if (profile.clan && profile.clan.name) {
            return res.status(409).json({ error: 'You are already in a clan.' });
        }

        const requestedName = value.name.trim();
        const requestedAbbreviation = value.abbreviation.trim();
        const requestedNameLower = requestedName.toLowerCase();
        const requestedAbbreviationLower = requestedAbbreviation.toLowerCase();

        const existingClanHolder = await usersCollection.findOne(
            {},
            {
                projection: {
                    _id: 1,
                    profile: 1,
                },
            }
        );

        if (existingClanHolder) {
            const users = await usersCollection
                .find(
                    {},
                    {
                        projection: {
                            _id: 1,
                            profile: 1,
                        },
                    }
                )
                .toArray();
            const duplicateClan = users.some((entry) => {
                const clan = normalizeUserProfile(entry).clan;
                if (!clan || !clan.name) {
                    return false;
                }
                const clanName = String(clan.name || '').trim().toLowerCase();
                const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
                return clanName === requestedNameLower || clanAbbreviation === requestedAbbreviationLower;
            });
            if (duplicateClan) {
                return res.status(409).json({ error: 'Clan name or abbreviation is already in use.' });
            }
        }

        const now = new Date();
        profile.clan = {
            name: requestedName,
            abbreviation: requestedAbbreviation,
            rankKey: 'clanLeader',
            customRankName: '',
            rank: DEFAULT_CLAN_RANK_NAMES.clanLeader,
            avatarUrl: '',
            joinedAt: now,
            bio: value.bio || '',
            createdBy: user.username,
            createdAt: now,
            customRankNames: normalizeClanRankNames(),
        };

        await usersCollection.updateOne(
            { _id: user._id },
            {
                $set: {
                    profile,
                },
            }
        );

        return res.status(201).json({
            ok: true,
            user: serializeUserForClient({
                ...user,
                profile,
            }),
        });
    } catch (error) {
        console.error('Clan creation error:', error);
        return res.status(500).json({ error: 'Unable to create clan.' });
    }
});

app.post('/api/clan/leave', requireSession, async (req, res) => {
    try {
        const user = await usersCollection.findOne({ username: req.authUser.username });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;

        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }

        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const isClanLeader = String(clan.rankKey || '').trim() === 'clanLeader';
        const allUsers = await usersCollection.find({}).toArray();
        const clanMembers = allUsers.filter((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }

            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            if (!entryClanName) {
                return false;
            }

            if (clanAbbreviation && entryClanAbbreviation) {
                return entryClanName === clanName && entryClanAbbreviation === clanAbbreviation;
            }

            return entryClanName === clanName;
        });

        const otherClanLeaders = clanMembers.filter((entry = {}) => {
            if (String(entry.username || '') === String(user.username || '')) {
                return false;
            }
            const entryClan = normalizeUserProfile(entry).clan;
            return String(entryClan && entryClan.rankKey ? entryClan.rankKey : '').trim() === 'clanLeader';
        });

        const shouldDisbandClan = isClanLeader && otherClanLeaders.length === 0;

        if (shouldDisbandClan) {
            await Promise.all(clanMembers.map(async (entry = {}) => {
                const entryProfile = normalizeUserProfile(entry);
                entryProfile.clan = null;
                await usersCollection.updateOne(
                    { _id: entry._id },
                    {
                        $set: {
                            profile: entryProfile
                        }
                    }
                );
            }));
        } else {
            profile.clan = null;
            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        profile
                    }
                }
            );
        }

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            disbanded: shouldDisbandClan,
            user: serializeUserForClient(updatedUser)
        });
    } catch (error) {
        console.error('Failed to leave clan', error);
        return res.status(500).json({ error: 'Unable to leave clan right now.' });
    }
});

app.post('/api/clan/update', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanUpdateSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'Valid clan details are required.' });
        }

        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'manageInfo')) {
            return res.status(403).json({ error: 'Your clan rank cannot manage clan info.' });
        }

        const currentClanName = String(clan.name || '').trim().toLowerCase();
        const currentClanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const requestedName = value.name.trim();
        const requestedAbbreviation = value.abbreviation.trim();
        const requestedNameLower = requestedName.toLowerCase();
        const requestedAbbreviationLower = requestedAbbreviation.toLowerCase();

        const allUsers = await usersCollection
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        username: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const clanMembers = allUsers.filter((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }
            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            return currentClanAbbreviation && entryClanAbbreviation
                ? entryClanName === currentClanName && entryClanAbbreviation === currentClanAbbreviation
                : entryClanName === currentClanName;
        });

        const duplicateClan = allUsers.some((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }
            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            const sameCurrentClan = currentClanAbbreviation && entryClanAbbreviation
                ? entryClanName === currentClanName && entryClanAbbreviation === currentClanAbbreviation
                : entryClanName === currentClanName;
            if (sameCurrentClan) {
                return false;
            }
            return entryClanName === requestedNameLower || entryClanAbbreviation === requestedAbbreviationLower;
        });

        if (duplicateClan) {
            return res.status(409).json({ error: 'Clan name or abbreviation is already in use.' });
        }

        await Promise.all(
            clanMembers.map(async (entry = {}) => {
                const entryProfile = normalizeUserProfile(entry);
                if (!entryProfile.clan) {
                    return;
                }
                entryProfile.clan = {
                    ...entryProfile.clan,
                    name: requestedName,
                    abbreviation: requestedAbbreviation,
                    bio: value.bio || '',
                };
                await usersCollection.updateOne(
                    { _id: entry._id },
                    {
                        $set: {
                            profile: entryProfile,
                        },
                    }
                );
            })
        );

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        console.error('Clan update error:', error);
        return res.status(500).json({ error: 'Unable to update clan.' });
    }
});

app.post('/api/clan/ranks', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanRankNamesSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'Valid custom rank details are required.' });
        }

        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'assignRanks')) {
            return res.status(403).json({ error: 'Your clan rank cannot assign ranks.' });
        }

        const currentClanName = String(clan.name || '').trim().toLowerCase();
        const currentClanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const allUsers = await usersCollection
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const clanMembers = allUsers.filter((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }
            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            return currentClanAbbreviation && entryClanAbbreviation
                ? entryClanName === currentClanName && entryClanAbbreviation === currentClanAbbreviation
                : entryClanName === currentClanName;
        });

        const normalizedName = value.name.trim();
        const previousName = value.previousName.trim();
        const rankKey = value.rankKey;
        const existingRankNames = normalizeClanRankNames(clan.customRankNames);
        const updatedRankNames = {
            ...existingRankNames,
            [rankKey]: [...existingRankNames[rankKey]],
        };

        if (previousName) {
            const targetIndex = updatedRankNames[rankKey].findIndex((entry) => entry === previousName);
            if (targetIndex === -1) {
                return res.status(404).json({ error: 'Custom rank not found.' });
            }
            const duplicateElsewhere = updatedRankNames[rankKey].some(
                (entry, index) => index !== targetIndex && entry.toLowerCase() === normalizedName.toLowerCase()
            );
            if (duplicateElsewhere) {
                return res.status(409).json({ error: 'That custom rank already exists for this tier.' });
            }
            updatedRankNames[rankKey][targetIndex] = normalizedName;
        } else {
            const duplicateRank = updatedRankNames[rankKey].some(
                (entry) => entry.toLowerCase() === normalizedName.toLowerCase()
            );
            if (duplicateRank) {
                return res.status(409).json({ error: 'That custom rank already exists for this tier.' });
            }
            updatedRankNames[rankKey].push(normalizedName);
        }

        await Promise.all(
            clanMembers.map(async (entry = {}) => {
                const entryProfile = normalizeUserProfile(entry);
                if (!entryProfile.clan) {
                    return;
                }
                const entryRankKey = normalizeClanRankKey(entryProfile.clan.rankKey, entry, entryProfile.clan);
                const nextCustomRankName =
                    entryProfile.clan.customRankName === previousName ? normalizedName : entryProfile.clan.customRankName;
                entryProfile.clan = {
                    ...entryProfile.clan,
                    customRankNames: updatedRankNames,
                    rankKey: entryRankKey,
                    rank:
                        nextCustomRankName && updatedRankNames[entryRankKey].includes(nextCustomRankName)
                            ? resolveClanRankLabel(entryRankKey, nextCustomRankName)
                        : resolveBaseClanRankLabel(entryRankKey),
                    customRankName:
                        nextCustomRankName && updatedRankNames[entryRankKey].includes(nextCustomRankName)
                            ? nextCustomRankName
                            : '',
                };
                await usersCollection.updateOne(
                    { _id: entry._id },
                    {
                        $set: {
                            profile: entryProfile,
                        },
                    }
                );
            })
        );

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        console.error('Clan rank update error:', error);
        return res.status(500).json({ error: 'Unable to update clan ranks.' });
    }
});

app.post('/api/clan/ranks/delete', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanRankDeleteSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'Valid custom rank details are required.' });
        }

        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }

        const currentClanName = String(clan.name || '').trim().toLowerCase();
        const currentClanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const allUsers = await usersCollection
            .find(
                {},
                {
                    projection: {
                        _id: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const clanMembers = allUsers.filter((entry = {}) => {
            const entryClan = normalizeUserProfile(entry).clan;
            if (!entryClan || !entryClan.name) {
                return false;
            }
            const entryClanName = String(entryClan.name || '').trim().toLowerCase();
            const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
            return currentClanAbbreviation && entryClanAbbreviation
                ? entryClanName === currentClanName && entryClanAbbreviation === currentClanAbbreviation
                : entryClanName === currentClanName;
        });

        const rankKey = value.rankKey;
        const targetName = value.name.trim();
        const existingRankNames = normalizeClanRankNames(clan.customRankNames);
        const targetIndex = existingRankNames[rankKey].findIndex((entry) => entry === targetName);
        if (targetIndex === -1) {
            return res.status(404).json({ error: 'Custom rank not found.' });
        }

        const updatedRankNames = {
            ...existingRankNames,
            [rankKey]: existingRankNames[rankKey].filter((entry) => entry !== targetName),
        };

        await Promise.all(
            clanMembers.map(async (entry = {}) => {
                const entryProfile = normalizeUserProfile(entry);
                if (!entryProfile.clan) {
                    return;
                }
                const entryRankKey = normalizeClanRankKey(entryProfile.clan.rankKey, entry, entryProfile.clan);
                const nextCustomRankName =
                    entryProfile.clan.customRankName === targetName ? '' : entryProfile.clan.customRankName;
                entryProfile.clan = {
                    ...entryProfile.clan,
                    customRankNames: updatedRankNames,
                    rankKey: entryRankKey,
                    rank:
                        nextCustomRankName && updatedRankNames[entryRankKey].includes(nextCustomRankName)
                            ? resolveClanRankLabel(entryRankKey, nextCustomRankName)
                            : resolveBaseClanRankLabel(entryRankKey),
                    customRankName:
                        nextCustomRankName && updatedRankNames[entryRankKey].includes(nextCustomRankName)
                            ? nextCustomRankName
                            : '',
                };
                await usersCollection.updateOne(
                    { _id: entry._id },
                    {
                        $set: {
                            profile: entryProfile,
                        },
                    }
                );
            })
        );

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        console.error('Clan rank delete error:', error);
        return res.status(500).json({ error: 'Unable to delete custom rank.' });
    }
});

app.get('/api/clan/members', requireSession, async (req, res) => {
    try {
        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }

        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const allUsers = await usersCollection
            .find(
                {},
                {
                    projection: {
                        username: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const members = allUsers
            .map((entry = {}) => ({
                username: entry.username,
                profile: normalizeUserProfile(entry),
            }))
            .filter((entry) => {
                const entryClan = entry.profile.clan;
                if (!entryClan || !entryClan.name) {
                    return false;
                }
                const entryClanName = String(entryClan.name || '').trim().toLowerCase();
                const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
                return clanAbbreviation && entryClanAbbreviation
                    ? entryClanName === clanName && entryClanAbbreviation === clanAbbreviation
                    : entryClanName === clanName;
            })
            .map((entry) => ({
                username: entry.username,
                rankKey: entry.profile.clan.rankKey || 'member',
                customRankName: entry.profile.clan.customRankName || '',
                rank: entry.profile.clan.rank || DEFAULT_CLAN_RANK_NAMES.member,
            }))
            .sort((left, right) => left.username.localeCompare(right.username));

        return res.json({ ok: true, members });
    } catch (error) {
        console.error('Clan member list error:', error);
        return res.status(500).json({ error: 'Unable to load clan members.' });
    }
});

app.post('/api/clan/member-rank', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanMemberRankSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'A valid member and rank are required.' });
        }

        const actingUser = await usersCollection.findOne({ username: req.authUser.username });
        if (!actingUser) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const actingProfile = normalizeUserProfile(actingUser);
        const clan = actingProfile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'assignRanks')) {
            return res.status(403).json({ error: 'Your clan rank cannot assign ranks.' });
        }

        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const targetUser = await usersCollection.findOne({ usernameLower: value.username.trim().toLowerCase() });
        if (!targetUser) {
            return res.status(404).json({ error: 'Player not found.' });
        }

        const targetProfile = normalizeUserProfile(targetUser);
        const targetClan = targetProfile.clan;
        if (!targetClan || !targetClan.name) {
            return res.status(400).json({ error: 'That player is not in a clan.' });
        }

        const targetClanName = String(targetClan.name || '').trim().toLowerCase();
        const targetClanAbbreviation = String(targetClan.abbreviation || '').trim().toLowerCase();
        const sameClan = clanAbbreviation && targetClanAbbreviation
            ? targetClanName === clanName && targetClanAbbreviation === clanAbbreviation
            : targetClanName === clanName;
        if (!sameClan) {
            return res.status(400).json({ error: 'That player is not in your clan.' });
        }

        const requestedCustomRankName = value.customRankName.trim();
        const allowedCustomRanks = normalizeClanRankNames(clan.customRankNames)[value.rankKey];
        if (requestedCustomRankName && !allowedCustomRanks.includes(requestedCustomRankName)) {
            return res.status(400).json({ error: 'That custom rank does not exist for the selected tier.' });
        }

        if (value.rankKey === 'clanLeader') {
            const allUsers = await usersCollection
                .find(
                    {},
                    {
                        projection: {
                            _id: 1,
                            username: 1,
                            profile: 1,
                        },
                    }
                )
                .toArray();

            const clanMembers = allUsers.filter((entry = {}) => {
                const entryClan = normalizeUserProfile(entry).clan;
                if (!entryClan || !entryClan.name) {
                    return false;
                }
                const entryClanName = String(entryClan.name || '').trim().toLowerCase();
                const entryClanAbbreviation = String(entryClan.abbreviation || '').trim().toLowerCase();
                return clanAbbreviation && entryClanAbbreviation
                    ? entryClanName === clanName && entryClanAbbreviation === clanAbbreviation
                    : entryClanName === clanName;
            });

            await Promise.all(
                clanMembers.map(async (entry = {}) => {
                    const entryProfile = normalizeUserProfile(entry);
                    if (!entryProfile.clan) {
                        return;
                    }
                    const isTarget =
                        String(entry.username || '').trim().toLowerCase() === targetUser.username.trim().toLowerCase();
                    const nextRankKey = isTarget
                        ? 'clanLeader'
                        : normalizeClanRankKey(entryProfile.clan.rankKey, entry, entryProfile.clan) === 'clanLeader'
                            ? 'leader'
                            : normalizeClanRankKey(entryProfile.clan.rankKey, entry, entryProfile.clan);
                    const nextCustomRankName = isTarget ? requestedCustomRankName : '';
                    entryProfile.clan = {
                        ...entryProfile.clan,
                        rankKey: nextRankKey,
                        customRankName: nextCustomRankName,
                        rank: nextCustomRankName
                            ? resolveClanRankLabel(nextRankKey, nextCustomRankName)
                            : resolveBaseClanRankLabel(nextRankKey),
                    };
                    await usersCollection.updateOne(
                        { _id: entry._id },
                        {
                            $set: {
                                profile: entryProfile,
                            },
                        }
                    );
                })
            );
        } else {
            targetProfile.clan = {
                ...targetProfile.clan,
                rankKey: value.rankKey,
                customRankName: requestedCustomRankName,
                rank:
                    requestedCustomRankName
                        ? resolveClanRankLabel(value.rankKey, requestedCustomRankName)
                        : resolveBaseClanRankLabel(value.rankKey),
            };
            await usersCollection.updateOne(
                { _id: targetUser._id },
                {
                    $set: {
                        profile: targetProfile,
                    },
                }
            );
        }

        const updatedUser = await usersCollection.findOne({ username: req.authUser.username });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        console.error('Clan member rank update error:', error);
        return res.status(500).json({ error: 'Unable to update member rank.' });
    }
});

app.get('/api/clan/recruitment', requireSession, async (req, res) => {
    try {
        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const clan = profile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You are not in a clan.' });
        }

        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const users = await usersCollection
            .find(
                {},
                {
                    projection: {
                        username: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();

        const outgoingInvitations = [];
        users.forEach((entry = {}) => {
            const entryProfile = normalizeUserProfile(entry);
            entryProfile.clanInvitations.forEach((invite) => {
                const inviteClanName = String(invite.clanName || '').trim().toLowerCase();
                const inviteClanAbbreviation = String(invite.clanAbbreviation || '').trim().toLowerCase();
                const sameClan = clanAbbreviation && inviteClanAbbreviation
                    ? inviteClanName === clanName && inviteClanAbbreviation === clanAbbreviation
                    : inviteClanName === clanName;
                if (!sameClan) {
                    return;
                }
                outgoingInvitations.push({
                    username: entry.username,
                    invitedAt: invite.invitedAt || null,
                });
            });
        });

        return res.json({
            ok: true,
            invitations: outgoingInvitations.sort((left, right) => {
                const leftTime = new Date(left.invitedAt || 0).getTime() || 0;
                const rightTime = new Date(right.invitedAt || 0).getTime() || 0;
                return rightTime - leftTime;
            }),
        });
    } catch (error) {
        console.error('Clan recruitment lookup error:', error);
        return res.status(500).json({ error: 'Unable to load clan invitations.' });
    }
});

app.post('/api/clan/invite', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanInviteSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'A valid username is required.' });
        }

        const inviter = await usersCollection.findOne({ username: req.authUser.username });
        if (!inviter) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const inviterProfile = normalizeUserProfile(inviter);
        const clan = inviterProfile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You must be in a clan to invite players.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'invite')) {
            return res.status(403).json({ error: 'Your clan rank cannot invite players.' });
        }

        const requestedUsername = value.username.trim();
        if (requestedUsername.toLowerCase() === inviter.username.toLowerCase()) {
            return res.status(400).json({ error: 'You cannot invite yourself.' });
        }

        const targetUser = await usersCollection.findOne({ usernameLower: requestedUsername.toLowerCase() });
        if (!targetUser) {
            return res.status(404).json({ error: 'Player not found.' });
        }

        const targetProfile = normalizeUserProfile(targetUser);
        if (targetProfile.clan && targetProfile.clan.name) {
            return res.status(409).json({ error: 'That player is already in a clan.' });
        }

        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const alreadyInvited = targetProfile.clanInvitations.some((invite) => {
            const inviteClanName = String(invite.clanName || '').trim().toLowerCase();
            const inviteClanAbbreviation = String(invite.clanAbbreviation || '').trim().toLowerCase();
            return clanAbbreviation && inviteClanAbbreviation
                ? inviteClanName === clanName && inviteClanAbbreviation === clanAbbreviation
                : inviteClanName === clanName;
        });

        if (alreadyInvited) {
            return res.status(409).json({ error: 'That player already has an invitation from your clan.' });
        }

        targetProfile.clanInvitations = [
            {
                clanName: clan.name,
                clanAbbreviation: clan.abbreviation || '',
                invitedBy: inviter.username,
                invitedUsername: targetUser.username,
                invitedAt: new Date(),
            },
            ...targetProfile.clanInvitations,
        ].slice(0, 50);

        await usersCollection.updateOne(
            { _id: targetUser._id },
            {
                $set: {
                    profile: targetProfile,
                },
            }
        );

        return res.status(201).json({ ok: true });
    } catch (error) {
        console.error('Clan invite error:', error);
        return res.status(500).json({ error: 'Unable to send clan invitation.' });
    }
});

app.post('/api/clan/invite/retract', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanInviteSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'A valid username is required.' });
        }

        const inviter = await usersCollection.findOne({ username: req.authUser.username });
        if (!inviter) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const inviterProfile = normalizeUserProfile(inviter);
        const clan = inviterProfile.clan;
        if (!clan || !clan.name) {
            return res.status(400).json({ error: 'You must be in a clan to retract invitations.' });
        }
        if (!clanRankHasPermission(clan.rankKey, 'invite')) {
            return res.status(403).json({ error: 'Your clan rank cannot retract invitations.' });
        }

        const targetUser = await usersCollection.findOne({ usernameLower: value.username.trim().toLowerCase() });
        if (!targetUser) {
            return res.status(404).json({ error: 'Player not found.' });
        }

        const targetProfile = normalizeUserProfile(targetUser);
        const clanName = String(clan.name || '').trim().toLowerCase();
        const clanAbbreviation = String(clan.abbreviation || '').trim().toLowerCase();
        const startingCount = targetProfile.clanInvitations.length;

        targetProfile.clanInvitations = targetProfile.clanInvitations.filter((invite) => {
            const inviteClanName = String(invite.clanName || '').trim().toLowerCase();
            const inviteClanAbbreviation = String(invite.clanAbbreviation || '').trim().toLowerCase();
            const sameClan = clanAbbreviation && inviteClanAbbreviation
                ? inviteClanName === clanName && inviteClanAbbreviation === clanAbbreviation
                : inviteClanName === clanName;
            return !sameClan;
        });

        if (targetProfile.clanInvitations.length === startingCount) {
            return res.status(404).json({ error: 'No active invitation found for that player.' });
        }

        await usersCollection.updateOne(
            { _id: targetUser._id },
            {
                $set: {
                    profile: targetProfile,
                },
            }
        );

        return res.json({ ok: true });
    } catch (error) {
        console.error('Clan invite retract error:', error);
        return res.status(500).json({ error: 'Unable to retract clan invitation.' });
    }
});

app.get('/api/clan/invitations', requireSession, async (req, res) => {
    try {
        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        const invitations = Array.isArray(profile.clanInvitations) ? profile.clanInvitations : [];
        if (!invitations.length) {
            return res.json({
                ok: true,
                invitations: [],
            });
        }

        const inviters = await usersCollection
            .find(
                { username: { $in: invitations.map((entry) => entry.invitedBy).filter(Boolean) } },
                {
                    projection: {
                        username: 1,
                        profile: 1,
                    },
                }
            )
            .toArray();
        const inviterMap = new Map(
            inviters.map((entry) => [String(entry.username || '').trim().toLowerCase(), normalizeUserProfile(entry)])
        );
        const validInvitations = invitations.filter((entry) => {
            const inviterProfile = inviterMap.get(String(entry.invitedBy || '').trim().toLowerCase());
            const inviterClan = inviterProfile && inviterProfile.clan ? inviterProfile.clan : null;
            if (!inviterClan || !inviterClan.name) {
                return false;
            }
            const sameClanName =
                String(inviterClan.name || '').trim().toLowerCase() === String(entry.clanName || '').trim().toLowerCase();
            if (!sameClanName) {
                return false;
            }
            if (entry.clanAbbreviation) {
                return (
                    String(inviterClan.abbreviation || '').trim().toLowerCase() ===
                    String(entry.clanAbbreviation || '').trim().toLowerCase()
                );
            }
            return true;
        });

        if (validInvitations.length !== invitations.length) {
            profile.clanInvitations = validInvitations;
            await usersCollection.updateOne(
                { _id: user._id },
                {
                    $set: {
                        profile,
                    },
                }
            );
        }

        return res.json({
            ok: true,
            invitations: validInvitations,
        });
    } catch (error) {
        console.error('Clan invitations lookup error:', error);
        return res.status(500).json({ error: 'Unable to load clan invitations.' });
    }
});

app.post('/api/clan/invitations/accept', requireSession, async (req, res) => {
    try {
        const { error: validationError, value } = clanInviteSchema.validate(req.body || {});
        if (validationError) {
            return res.status(400).json({ error: 'A valid clan name is required.' });
        }

        const user = await usersCollection.findOne({ username: req.authUser.username });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const profile = normalizeUserProfile(user);
        if (profile.clan && profile.clan.name) {
            return res.status(409).json({ error: 'You are already in a clan.' });
        }

        const requestedClanName = value.username.trim().toLowerCase();
        const invitation = (Array.isArray(profile.clanInvitations) ? profile.clanInvitations : []).find(
            (entry) => String(entry.clanName || '').trim().toLowerCase() === requestedClanName
        );
        if (!invitation) {
            return res.status(404).json({ error: 'Clan invitation not found.' });
        }

        const inviter = await usersCollection.findOne({ username: invitation.invitedBy });
        if (!inviter) {
            return res.status(404).json({ error: 'Inviting clan could not be found.' });
        }

        const inviterProfile = normalizeUserProfile(inviter);
        const inviterClan = inviterProfile.clan;
        if (!inviterClan || !inviterClan.name) {
            return res.status(404).json({ error: 'Inviting clan could not be found.' });
        }

        const sameClanName =
            String(inviterClan.name || '').trim().toLowerCase() === String(invitation.clanName || '').trim().toLowerCase();
        if (!sameClanName) {
            return res.status(409).json({ error: 'That invitation is no longer valid.' });
        }

        profile.clan = {
            name: inviterClan.name,
            abbreviation: inviterClan.abbreviation || '',
            rankKey: 'member',
            customRankName: '',
            rank: resolveBaseClanRankLabel('member'),
            avatarUrl: inviterClan.avatarUrl || '',
            joinedAt: new Date(),
            bio: inviterClan.bio || '',
            experiencePoints: Math.max(0, Number(inviterClan.experiencePoints) || 0),
            createdBy: inviterClan.createdBy || inviter.username,
            createdAt: inviterClan.createdAt || new Date(),
            customRankNames: normalizeClanRankNames(inviterClan.customRankNames),
        };
        profile.clanInvitations = (Array.isArray(profile.clanInvitations) ? profile.clanInvitations : []).filter(
            (entry) => String(entry.clanName || '').trim().toLowerCase() !== requestedClanName
        );

        await usersCollection.updateOne(
            { _id: user._id },
            {
                $set: {
                    profile,
                },
            }
        );

        const updatedUser = await usersCollection.findOne({ _id: user._id });
        return res.json({
            ok: true,
            user: serializeUserForClient(updatedUser),
        });
    } catch (error) {
        console.error('Clan invitation accept error:', error);
        return res.status(500).json({ error: 'Unable to accept clan invitation.' });
    }
});

// Basic static routes for the frontend
app.get(['/', '/selection-login', '/selection-login.html'], (req, res) => {
    if (req.path === '/selection-login') return res.redirect(308, '/selection-login.html');
    res.sendFile(path.join(__dirname, 'selection-login.html'));
});

app.get(['/selection', '/selection.html'], (req, res) => {
    if (req.path === '/selection') return res.redirect(308, req.originalUrl.replace('/selection', '/selection.html'));
    res.sendFile(path.join(__dirname, 'selection.html'));
});

app.get(['/tower', '/tower.html'], (req, res) => {
    if (req.path === '/tower') return res.redirect(308, req.originalUrl.replace('/tower', '/tower.html'));
    res.sendFile(path.join(__dirname, 'tower.html'));
});

app.get(['/ingame', '/ingame.html'], (req, res) => {
    if (req.path === '/ingame') return res.redirect(308, req.originalUrl.replace('/ingame', '/ingame.html'));
    res.sendFile(path.join(__dirname, 'ingame.html'));
});

app.get(['/admin', '/admin.html'], requireSession, async (req, res) => {
    const role = String(req.authUser?.role || '').trim().toLowerCase();
    if (role === 'admin') return res.sendFile(path.join(__dirname, 'admin.html'));
    if (role === 'global_moderator') return res.sendFile(path.join(__dirname, 'globalmoderator-acp.html'));
    return res.redirect('/');
});

app.get(['/profile', '/profile.html'], (req, res) => {
    res.sendFile(path.join(__dirname, 'profile.html'));
});

app.get(['/changeavatar', '/changeavatar.html'], (req, res) => {
    res.sendFile(path.join(__dirname, 'changeavatar.html'));
});

app.get(['/resetaccount', '/resetaccount.html'], (req, res) => {
    res.sendFile(path.join(__dirname, 'resetaccount.html'));
});

app.get(['/changebackgrounds', '/changebackgrounds.html'], (req, res) => {
    res.sendFile(path.join(__dirname, 'changebackgrounds.html'));
});

// The page was once named "clan panel.html"; old links and bookmarks still land on it.
app.use((req, res, next) => (req.method === 'GET' && /^\/clan(%20| )panel\.html$/i.test(req.path)
    ? res.redirect(301, '/clanpanel.html')
    : next()));
app.get('/clan-panel', (req, res) => {
    res.sendFile(path.join(__dirname, 'clanpanel.html'));
});

app.get(['/editmission', '/editmission.html'], requireSession, async (req, res) => {
    if (String(req.authUser?.role || '').trim().toLowerCase() !== 'admin') {
        return res.redirect('/');
    }
    return res.sendFile(path.join(__dirname, 'editmission.html'));
});

const startServer = async () => {
    await initDb();

    const server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`Naruto-Arena API listening on http://localhost:${PORT}`);
    });
    attachWebSocketSupport(server);

    let httpsServer = null;
    if (HTTPS_KEY_PATH && HTTPS_CERT_PATH) {
        try {
            const key = fs.readFileSync(HTTPS_KEY_PATH);
            const cert = fs.readFileSync(HTTPS_CERT_PATH);
            httpsServer = https.createServer({ key, cert }, app);
            httpsServer.listen(PORT + 1, () =>
                console.log(`Naruto-Arena API (HTTPS) listening on https://localhost:${PORT + 1}`)
            );
            attachWebSocketSupport(httpsServer);
        } catch (error) {
            console.error('Failed to start HTTPS server:', error);
        }
    }

    if (!turnSweepTimer) {
        turnSweepTimer = setInterval(() => {
            sweepExpiredMatches().catch((error) => {
                console.error('Failed to sweep expired matches:', error);
            });
        }, 2000);
    }

    if (!sessionCacheSweepTimer) {
        sessionCacheSweepTimer = setInterval(() => {
            const now = Date.now();
            for (const [token, entry] of sessionUserCache) {
                if (entry.expiresAt <= now) {
                    sessionUserCache.delete(token);
                }
            }
        }, 60000);
    }

    // Render stops the server with SIGTERM on every deploy; Ctrl+C sends SIGINT locally.
    // Stop taking work, let in-flight match saves finish, then close the database.
    let shuttingDown = false;
    const shutdown = async (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`${signal} received: shutting down.`);
        // Never hang a deploy: exit after 10 seconds whatever is left.
        setTimeout(() => process.exit(0), 10000).unref();
        [turnSweepTimer, sessionCacheSweepTimer].forEach((timer) => timer && clearInterval(timer));
        turnSweepTimer = null;
        sessionCacheSweepTimer = null;
        server.close();
        if (httpsServer) httpsServer.close();
        wsConnections.forEach((ws) => {
            try {
                ws.close(1012, 'Server restarting');
            } catch (error) {
                // Ignore socket close failures.
            }
        });
        wsConnections.clear();
        try {
            wsServer.close();
        } catch (error) {
            // Ignore websocket server shutdown failures.
        }
        await Promise.allSettled([...pendingMatchSaves]);
        if (mongoClient) {
            await mongoClient.close().catch((error) => console.error('Failed to close MongoDB:', error));
        }
        server.closeAllConnections?.();
        process.exit(0);
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
};

if (require.main === module) {
    startServer().catch((error) => {
        console.error('Failed to initialize the server:', error);
        process.exit(1);
    });
}

module.exports = {
    isPublicStaticPath,
    initializeEconomyState,
    buildMatchPayloadForUser,
    getDefaultMissionCatalog,
    resolveMissionCatalogState,
    getMissionTagGoalIncrement,
    getProgressForMissionRevision,
    normalizeMissionCatalog,
    awardMissionCompletion,
    buildDefaultUserProfile,
    getCharacterAvailability,
    getMissionLockedCharacterIds,
    filterMissionsForViewer,
    getMissionUnlockState,
    createBattleBotPlayer,
    getBattleBotQueueWaitMs,
    pickBattleBotQueueWaitMs,
    resolveLadderRewardsForResult,
    rollEliteEncounter,
    createEliteBossPlayer,
    buildBattleBotTeam,
    canQueueEntriesMeet,
    normalizeQuestsState,
    questPeriodKey,
    questPeriodResetsAt,
    recordQuestProgress,
    tallyQueuedQuestProgress,
    recordQuestMatchResults,
    getPlayerHiddenCharacterIds,
    findPlayerHiddenCharacterInTeam,
    canFieldHiddenCharacter,
    getEarlyAccessCharacterIds,
    earlyAccessModeRefusal,
    assertTeamCanBeUsed,
    normalizeUserProfile,
    serializeUserForClient,
    attachEquippedSkins,
    applyMatchSkinsToRoster,
    canReadSupporterNews,
    serializeNewsPost,
    getImageAlphaFromBuffer,
    applyEliteBossVitality,
    ELITE_ENCOUNTER_CHANCE,
    applyMissionProgressForUsers,
    applyMatchCompletionRewards,
    resolveRosterIndicesForCharacterIds,
    applyTowerSetupToBoard,
    serializeTowerEncounter,
    // Tests only: lets mission and reward code run against an in-memory users collection.
    __setTestUsersCollection: (collection) => { usersCollection = collection; },
    // Tests only: run the boot-time roster load and retirement rules against in-memory data.
    getStoredCharacters,
    __setTestCharacterMigrations: (migrations) => { CHARACTER_MIGRATIONS = migrations; },
    addEnmaAssistIndicator,
    __setTestAppStateCollection: (collection) => { appStateCollection = collection; },
    // Tests only: Character Mastery storage.
    __setTestMasteryCollections: ({ records, awards, log } = {}) => {
        characterMasteryCollection = records;
        characterMasteryAwardsCollection = awards;
        characterMasteryLogCollection = log;
    },
    masteryService,
    __setTestCharacters: (characters) => { charactersData = characters; },
    __getCharacters: () => charactersData,
    app,
};


