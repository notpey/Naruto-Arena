// Black Market skins: cosmetic-only picture swaps for an existing character, bought with Blood.
// A skin never changes gameplay. It replaces the character's face picture and, optionally, any of
// its skill images (animated GIFs allowed). Skill images it leaves out keep the original art.
const { normalizeImgurUrl } = require('./cosmeticsRules');

const STATUSES = ['draft', 'live', 'retired'];
const NAME_LIMIT = 40;
const DESCRIPTION_LIMIT = 160;
const MAX_PRICE = 1000;
const MIN_IMAGE_SIZE = 64;
const IMAGE_FORMATS = ['png', 'jpeg', 'gif', 'webp'];

const getSkinStatus = (skin) => (STATUSES.includes(skin?.status) ? skin.status : 'live');
const isSkinOnSale = (skin) => getSkinStatus(skin) === 'live';

function slugify(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'skin';
}

function createSkinId(name) {
    return `skin_${slugify(name)}_${Math.random().toString(36).slice(2, 6)}`;
}

const skillIdsOf = (character) => (Array.isArray(character?.skills) ? character.skills : [])
    .map((skill) => (typeof skill?.id === 'string' ? skill.id : ''))
    .filter(Boolean);

// Validates an admin create (no `existing`) or a partial update. `findCharacter(characterId)` returns
// the live roster entry. Image contents are checked separately (see checkSkinImage).
function validateSkinInput(input = {}, existing = null, findCharacter = () => null) {
    const errors = [];
    const has = (key) => !existing || Object.prototype.hasOwnProperty.call(input, key);
    const skin = existing ? { ...existing } : {};

    // The base character is fixed once a skin exists: owners bought it for that character.
    const characterId = existing ? existing.characterId : String(input.characterId || '').trim();
    const character = characterId ? findCharacter(characterId) : null;
    if (!character) {
        return { skin, errors: [existing ? 'This skin\'s character is no longer on the roster.' : 'Pick the character this skin is for.'] };
    }
    skin.characterId = characterId;

    if (has('name')) {
        const name = String(input.name || '').trim().replace(/\s+/g, ' ');
        if (!name) errors.push('A name is required.');
        else if (name.length > NAME_LIMIT) errors.push(`Names can be at most ${NAME_LIMIT} characters.`);
        skin.name = name;
    }
    if (has('description')) {
        const description = String(input.description || '').trim();
        if (description.length > DESCRIPTION_LIMIT) errors.push(`Descriptions can be at most ${DESCRIPTION_LIMIT} characters.`);
        skin.description = description;
    }
    if (has('price')) {
        const price = Number(input.price);
        if (input.price === '' || input.price == null || !Number.isInteger(price) || price < 0 || price > MAX_PRICE) {
            errors.push(`Price must be a whole number of Blood from 0 to ${MAX_PRICE}.`);
        }
        skin.price = price;
    }
    if (has('status')) {
        const status = String(input.status || (existing ? '' : 'draft')).trim().toLowerCase();
        if (!STATUSES.includes(status)) errors.push('Status must be draft, live, or retired.');
        skin.status = status;
    }
    if (has('facePicture')) {
        const requested = String(input.facePicture || '').trim();
        if (existing && requested === existing.facePicture) {
            skin.facePicture = existing.facePicture;
        } else {
            const normalized = normalizeImgurUrl(requested);
            if (normalized.error) errors.push(`Character picture: ${normalized.error}`);
            skin.facePicture = normalized.url || requested;
        }
    }
    if (has('skillImages')) {
        const raw = input.skillImages && typeof input.skillImages === 'object' && !Array.isArray(input.skillImages)
            ? input.skillImages : {};
        const known = new Set(skillIdsOf(character));
        const skillNames = new Map((character.skills || []).map((skill) => [skill?.id, skill?.name || skill?.id]));
        const skillImages = {};
        Object.entries(raw).forEach(([skillId, value]) => {
            const requested = String(value || '').trim();
            if (!requested) return; // Left empty: the skill keeps its original image.
            if (!known.has(skillId)) {
                errors.push(`${character.name || characterId} has no skill “${skillId}”.`);
                return;
            }
            if (existing && existing.skillImages && existing.skillImages[skillId] === requested) {
                skillImages[skillId] = requested;
                return;
            }
            const normalized = normalizeImgurUrl(requested);
            if (normalized.error) errors.push(`${skillNames.get(skillId)}: ${normalized.error}`);
            else skillImages[skillId] = normalized.url;
        });
        skin.skillImages = skillImages;
    }
    if (!skin.skillImages || typeof skin.skillImages !== 'object') skin.skillImages = {};
    return { skin, errors };
}

// Problems with an image file, given what inspectRemoteImage reports.
function checkSkinImage(info) {
    const errors = [];
    const warnings = [];
    if (!IMAGE_FORMATS.includes(info.format)) {
        errors.push('Use a PNG, JPG, GIF, or WebP image.');
    }
    if (info.width !== info.height) {
        errors.push(`The image must be square; this one is ${info.width}×${info.height}.`);
    }
    if (Math.min(info.width, info.height) < MIN_IMAGE_SIZE) {
        errors.push(`The image must be at least ${MIN_IMAGE_SIZE}×${MIN_IMAGE_SIZE}; this one is ${info.width}×${info.height}.`);
    }
    if (Math.max(info.width, info.height) > 512) {
        warnings.push('This image is larger than it needs to be; 100–150px loads faster in battle.');
    }
    return { errors, warnings };
}

// Every image link a skin uses, for checking before it is saved.
const skinImageUrls = (skin) => [skin.facePicture, ...Object.values(skin.skillImages || {})].filter(Boolean);

// What a match or roster needs to draw a skin: no prices, statuses, or descriptions.
const skinView = (skin) => (skin ? {
    skinId: skin.id,
    name: skin.name || '',
    facePicture: skin.facePicture || '',
    skillImages: { ...(skin.skillImages || {}) },
} : null);

// A copy of the roster character drawn with the skin. The originals stay on base* fields so
// screens that must show the real character (the Ryo shop, the Black Market preview) still can.
function applySkinToCharacter(character, view) {
    if (!character || !view) return character;
    const skillImages = view.skillImages || {};
    return {
        ...character,
        baseFacePicture: character.baseFacePicture || character.facePicture || '',
        facePicture: view.facePicture || character.facePicture,
        skin: { id: view.skinId, name: view.name },
        skills: (Array.isArray(character.skills) ? character.skills : []).map((skill) => {
            const image = skill && skill.id ? skillImages[skill.id] : '';
            if (!image) return skill;
            return { ...skill, baseSkillimage: skill.baseSkillimage || skill.skillimage || '', skillimage: image };
        }),
    };
}

module.exports = {
    STATUSES,
    NAME_LIMIT,
    DESCRIPTION_LIMIT,
    MAX_PRICE,
    getSkinStatus,
    isSkinOnSale,
    createSkinId,
    validateSkinInput,
    checkSkinImage,
    skinImageUrls,
    skinView,
    applySkinToCharacter,
};
