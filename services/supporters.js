// Supporter (Patreon) tiers. Admins set a player's tier in Player Accounts; perks check it here.
// The tier is stored on the account (user.supporter.tier), apart from the staff site rank.
const TIERS = ['genin', 'chunin', 'jonin', 'sannin', 'kage'];
const TIER_LABELS = { genin: 'Genin', chunin: 'Chunin', jonin: 'Jonin', sannin: 'Sannin', kage: 'Kage' };
// The lowest tier that plays characters set to "Jonin+ early access".
const EARLY_ACCESS_TIER = 'jonin';

const normalizeSupporterTier = (value) => {
    const tier = String(value || '').trim().toLowerCase();
    return TIERS.includes(tier) ? tier : '';
};

// Accepts a user document, a serialized user, the bare supporter object, or a tier name.
const getSupporterTier = (userOrSupporter) => {
    if (typeof userOrSupporter === 'string') return normalizeSupporterTier(userOrSupporter);
    if (!userOrSupporter || typeof userOrSupporter !== 'object') return '';
    const supporter = Object.prototype.hasOwnProperty.call(userOrSupporter, 'supporter')
        ? userOrSupporter.supporter
        : userOrSupporter;
    return normalizeSupporterTier(supporter && typeof supporter === 'object' ? supporter.tier : supporter);
};

const tierRank = (tier) => TIERS.indexOf(normalizeSupporterTier(tier));

const hasSupporterTier = (userOrSupporter, minimumTier) => {
    const rank = tierRank(getSupporterTier(userOrSupporter));
    return rank !== -1 && rank >= tierRank(minimumTier);
};

const isSupporter = (userOrSupporter) => getSupporterTier(userOrSupporter) !== '';

const serializeSupporter = (user) => {
    const tier = getSupporterTier(user);
    return { tier, label: tier ? TIER_LABELS[tier] : '' };
};

module.exports = {
    TIERS,
    TIER_LABELS,
    EARLY_ACCESS_TIER,
    normalizeSupporterTier,
    getSupporterTier,
    hasSupporterTier,
    isSupporter,
    serializeSupporter,
};
