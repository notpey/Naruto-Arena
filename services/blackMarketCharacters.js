// Characters sold only in the Black Market, for Blood. They stay locked until bought: missions,
// the Ryo shop and the daily prize wheel never hand them out. Players who already own one keep it.
const BLACK_MARKET_CHARACTERS = Object.freeze([
    Object.freeze({ characterId: 'kurama', price: 1 }),
]);

const BLACK_MARKET_CHARACTER_IDS = new Set(BLACK_MARKET_CHARACTERS.map((entry) => entry.characterId));

const findBlackMarketCharacter = (characterId) =>
    BLACK_MARKET_CHARACTERS.find((entry) => entry.characterId === String(characterId || '').trim()) || null;

const isBlackMarketCharacter = (characterId) => BLACK_MARKET_CHARACTER_IDS.has(String(characterId || '').trim());

module.exports = { BLACK_MARKET_CHARACTERS, BLACK_MARKET_CHARACTER_IDS, findBlackMarketCharacter, isBlackMarketCharacter };
