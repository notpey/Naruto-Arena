// One-time migration: rewritten skill and passive descriptions (Nov 28) for the 46 playable
// characters. Text-level: only the descriptions named below are copied from the character
// files; numbers, effects, art and every other admin edit are kept. Skills not named here,
// status tooltips and biographies are left alone.
const DESCRIPTION_UPDATE_1128_MIGRATION_ID = 'skill-description-rewrite-2026-11-28';

// characterId -> the skill ids whose description changes, and whether the passive's does.
const CHANGES = {
    "uzumaki-naruto": { skills: ["uzumaki-naruto-uzumaki-naruto-combo", "uzumaki-naruto-shadow-clones", "uzumaki-naruto-rasengan"], passive: true },
    "uchiha-sasuke": { skills: ["uchiha-sasuke-shadow-shuriken-technique", "uchiha-sasuke-ninja-wire-trap", "uchiha-sasuke-chidori", "uchiha-sasuke-dragon-flame-jutsu"], passive: true },
    "haruno-sakura": { skills: ["haruno-sakura-sakura-kick", "haruno-sakura-mental-overwhelm", "haruno-sakura-rudimentary-healing", "haruno-sakura-clone-technique", "haruno-sakura-inner-mental-overwhelm"], passive: true },
    "hatake-kakashi": { skills: ["hatake-kakashi-sharingan-counter", "hatake-kakashi-summoning-ninja-dogs", "hatake-kakashi-earth-style-headhunter-jutsu", "hatake-kakashi-defender", "hatake-kakashi-raikiri"], passive: true },
    "umino-iruka": { skills: ["umino-iruka-kunai-parry"], passive: false },
    "mizuki": { skills: ["mizuki-kunai-ambush", "mizuki-execution-shuriken", "mizuki-meld-in-the-shadows"], passive: true },
    "momochi-zabuza": { skills: ["momochi-zabuza-kubikiribocho", "momochi-zabuza-water-prison-technique", "momochi-zabuza-hidden-mist-technique"], passive: true },
    "haku": { skills: ["haku-flying-needles-of-death", "haku-acupuncture", "haku-demonic-mirroring-ice-crystals", "haku-flying-needles-of-death-mirrors", "haku-acupuncture-mirrors"], passive: true },
    "demon-brothers": { skills: ["demon-brothers-chain-wrap", "demon-brothers-bladed-gauntlet", "demon-brothers-water-melding", "demon-brothers-vanish", "demon-brothers-chain-shred"], passive: true },
    "sarutobi-hiruzen": { skills: ["sarutobi-hiruzen-crystal-ball-technique", "sarutobi-hiruzen-mission-assignment", "sarutobi-hiruzen-search-party", "sarutobi-hiruzen-hokages-guard"], passive: true },
    "gato": { skills: ["gato-hired-help", "gato-bounty-contract", "gato-no-loose-ends"], passive: true },
    "zori-and-waraji": { skills: ["zori-and-waraji-iaido", "zori-and-waraji-savage-slash", "zori-and-waraji-bodyguards"], passive: true },
    "yamanaka-ino": { skills: ["yamanaka-ino-mind-transfer-feint", "yamanaka-ino-mind-body-switch", "yamanaka-ino-chakra-hair-strand-trap", "yamanaka-ino-ino-block", "yamanaka-ino-forced-betrayal"], passive: true },
    "sarutobi-konohamaru": { skills: ["sarutobi-konohamaru-cloak-of-invisibility-technique", "sarutobi-konohamaru-sexy-jutsu-konohamaru-style", "sarutobi-konohamaru-shuriken-and-trap-ambush"], passive: true },
    "ebisu": { skills: ["ebisu-water-walking", "ebisu-textbook-taijutsu", "ebisu-strict-discipline"], passive: true },
    "aburame-shino": { skills: ["aburame-shino-female-bug", "aburame-shino-chakra-leach", "aburame-shino-infestation"], passive: true },
    "hyuuga-hinata": { skills: ["hyuuga-hinata-hinata-gentle-fist", "hyuuga-hinata-eight-trigrams-64-palms", "hyuuga-hinata-secret-ointment"], passive: true },
    "inuzuka-kiba": { skills: ["inuzuka-kiba-dynamic-air-marking", "inuzuka-kiba-garouga", "inuzuka-kiba-double-headed-wolf", "inuzuka-kiba-double-garouga"], passive: true },
    "rock-lee": { skills: ["rock-lee-high-speed-taijutsu", "rock-lee-front-lotus", "rock-lee-final-lotus", "rock-lee-high-speed-follow-up"], passive: true },
    "tenten": { skills: ["tenten-twin-rising-dragons", "tenten-twin-rising-dragons-trap", "tenten-twin-rising-dragons-full-release"], passive: true },
    "neji-hyuuga": { skills: ["neji-hyuuga-neji-gentle-fist", "neji-hyuuga-eight-trigrams-revolving-heaven", "neji-hyuuga-eight-trigrams-sixty-four-palms"], passive: true },
    "gaara-of-the-desert": { skills: ["gaara-of-the-desert-sand-binding-coffin", "gaara-of-the-desert-desert-funeral", "gaara-of-the-desert-sand-sphere"], passive: true },
    "kankuro": { skills: ["kankuro-poison-bomb", "kankuro-puppet-replacement-technique"], passive: true },
    "temari": { skills: ["temari-cutting-whirlwind", "temari-summoning-quick-beheading-dance", "temari-dust-wind", "temari-backflip"], passive: false },
    "akadou-yoroi": { skills: ["akadou-yoroi-energy-drain", "akadou-yoroi-draining-assault", "akadou-yoroi-chakra-block"], passive: true },
    "oboro": { skills: ["oboro-underground-ambush", "oboro-exploding-kunais", "oboro-haze-clones", "oboro-exploding-kunais-haze"], passive: true },
    "shigure": { skills: ["shigure-sprinkling-needles", "shigure-needle-barrage"], passive: true },
    "dosu-kinuta": { skills: ["dosu-kinuta-vibrating-sound-drill", "dosu-kinuta-sound-manipulation", "dosu-kinuta-melody-arm-tuning", "dosu-kinuta-dosu-dodge", "dosu-kinuta-vibrating-sound-drill-enhanced", "dosu-kinuta-sound-manipulation-enhanced"], passive: true },
    "tsuchi-kin": { skills: ["tsuchi-kin-illusion-bell-needles", "tsuchi-kin-needle-and-bell-trap", "tsuchi-kin-unnerving-bells", "tsuchi-kin-sharp-analysis"], passive: true },
    "zaku-abumi": { skills: ["zaku-abumi-air-cutter", "zaku-abumi-sound-wall", "zaku-abumi-extreme-air-cutter", "zaku-abumi-sound-deflection"], passive: true },
    "akimichi-chouji": { skills: ["akimichi-chouji-snack-time", "akimichi-chouji-butterfly-finale", "akimichi-chouji-butterfly-reflexes"], passive: true },
    "nara-shikamaru": { skills: ["nara-shikamaru-meditate", "nara-shikamaru-shadow-neck-bind", "nara-shikamaru-shadow-imitation", "nara-shikamaru-shikamaru-hide"], passive: true },
    "tsurugi-misumi": { skills: ["tsurugi-misumi-tighten-joints", "tsurugi-misumi-misumi-block"], passive: false },
    "shiore-orochimaru": { skills: ["shiore-orochimaru-devour", "shiore-orochimaru-skin-shed"], passive: true },
    "baki": { skills: ["baki-flak-jacket", "baki-baki-teleportation"], passive: false },
    "gekko-hayate": { skills: ["gekko-hayate-dance-of-the-crescent-moon", "gekko-hayate-eavesdrop", "gekko-hayate-backflip-dodge"], passive: true },
    "mitarashi-anko": { skills: ["mitarashi-anko-dual-pin", "mitarashi-anko-hidden-shadow-snake-hand", "mitarashi-anko-quick-reflexes"], passive: true },
    "young-kakashi": { skills: ["young-kakashi-white-fang-slash", "young-kakashi-amateur-raikiri", "young-kakashi-implanted-sharingan"], passive: false },
    "uchiha-obito": { skills: ["uchiha-obito-piercing-stab", "uchiha-obito-goukakyuu-no-jutsu", "uchiha-obito-parting-gift"], passive: true },
    "nohara-rin": { skills: ["nohara-rin-pit-trap", "nohara-rin-healing-touch", "nohara-rin-medical-kit"], passive: true },
    "namikaze-minato": { skills: ["namikaze-minato-flying-thunder-god", "namikaze-minato-chakra-surveillance", "namikaze-minato-custom-kunai"], passive: true },
    "pakkun": { skills: ["pakkun-pakkun-bite", "pakkun-aggressive-genjutsu-dispel", "pakkun-supersoft-paw", "pakkun-guardian-dog", "pakkun-aggressive-genjutsu-dispel-guardian", "pakkun-supersoft-paw-guardian"], passive: true },
    "rehabilitated-gaara": { skills: ["rehabilitated-gaara-quicksand-waterfall", "rehabilitated-gaara-desert-imperial-funeral", "rehabilitated-gaara-sand-mastery"], passive: true },
    "shizune": { skills: ["shizune-prepared-needle-shot", "shizune-poison-mist", "shizune-healing-resuscitation-regeneration"], passive: true },
    "tsunade": { skills: ["tsunade-heavenly-foot-of-pain", "tsunade-creation-rebirth", "tsunade-major-summoning-katsuyu", "tsunade-slug-division"], passive: true },
    "tayuya": { skills: ["tayuya-summoning-doki", "tayuya-revolt-of-the-demon-world", "tayuya-demonic-flute-genjutsu", "tayuya-demonic-flute-phantom-sound-chains"], passive: true },
};
const DESCRIPTION_UPDATE_1128_CHARACTER_IDS = Object.keys(CHANGES);

const applyDescriptionUpdate1128 = (entry, seedEntry) => {
    const change = CHANGES[entry?.characterId];
    if (!change || !seedEntry) return entry;
    const seedSkills = new Map((Array.isArray(seedEntry.skills) ? seedEntry.skills : []).map((skill) => [skill?.id, skill]));
    const next = { ...entry };
    if (Array.isArray(entry.skills)) {
        next.skills = entry.skills.map((skill) => {
            const from = seedSkills.get(skill?.id);
            if (!change.skills.includes(skill?.id) || typeof from?.skilldescription !== 'string') return skill;
            return { ...skill, skilldescription: from.skilldescription };
        });
    }
    if (change.passive && entry.passive && typeof seedEntry.passive?.description === 'string') {
        next.passive = { ...entry.passive, description: seedEntry.passive.description };
    }
    return next;
};

module.exports = {
    DESCRIPTION_UPDATE_1128_MIGRATION_ID,
    DESCRIPTION_UPDATE_1128_CHARACTER_IDS,
    applyDescriptionUpdate1128,
};
