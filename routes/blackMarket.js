const express = require('express');
const { isSkinOnSale, skinView } = require('../services/skinRules');
const { BLACK_MARKET_CHARACTERS, findBlackMarketCharacter } = require('../services/blackMarketCharacters');

const LEDGER_LIMIT = 50;
const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,127}$/i;

// The Black Market: character skins, and a few characters, bought with Blood. The server owns prices, balances,
// ownership and what is equipped; the shop only renders it and sends the player's choices.
module.exports = function createBlackMarketRouter(context = {}) {
    const router = express.Router();
    const {
        usersCollection,
        skinsService,
        normalizeUserProfile = (user) => user?.profile || {},
        // Returns the roster character (with display-ready images) or null.
        getCharacter = () => null,
        // { hidden, unlocked } for this player and character (Character Access and ownership).
        getCharacterAccess = async () => ({ hidden: true, unlocked: false }),
    } = context;
    const requireSession = typeof context.requireSession === 'function' ? context.requireSession : (req, res, next) => next();

    const describeSkin = (skin, profile) => {
        const character = getCharacter(skin.characterId) || {};
        const owned = (profile.inventory?.skins || []).includes(skin.id);
        const skillImages = skin.skillImages || {};
        return {
            id: skin.id,
            name: skin.name || skin.id,
            description: skin.description || '',
            price: Math.max(0, Number(skin.price) || 0),
            characterId: skin.characterId,
            characterName: character.name || skin.characterId,
            baseFacePicture: character.facePicture || '',
            facePicture: skin.facePicture || character.facePicture || '',
            // Every skill, in roster order, with the skin's image where it has one.
            skills: (Array.isArray(character.skills) ? character.skills : [])
                .filter((skill) => skill && skill.id)
                .map((skill) => ({
                    id: skill.id,
                    name: skill.name || '',
                    baseImage: skill.skillimage || '',
                    image: skillImages[skill.id] || skill.skillimage || '',
                    reskinned: Boolean(skillImages[skill.id]),
                    alternate: Boolean(skill.omitFromSelectionViewer),
                })),
            owned,
            retired: !isSkinOnSale(skin),
            equipped: profile.equippedSkins?.[skin.characterId] === skin.id,
        };
    };

    // Characters sold here, unless Character Access hides them from this player.
    const describeCharacters = async (user, profile) => {
        const listed = [];
        for (const entry of BLACK_MARKET_CHARACTERS) {
            const character = getCharacter(entry.characterId);
            if (!character) continue;
            const access = await getCharacterAccess(user, profile, entry.characterId);
            if (access.hidden) continue;
            listed.push({
                characterId: entry.characterId,
                name: character.name || entry.characterId,
                description: character.characterdeescription || character.description || '',
                facePicture: character.facePicture || '',
                price: entry.price,
                owned: Boolean(access.unlocked),
            });
        }
        return listed;
    };

    const buildPayload = async (user) => {
        const profile = normalizeUserProfile(user);
        const owned = new Set(profile.inventory?.skins || []);
        const skins = (await skinsService.loadCatalog())
            // Drafts stay hidden; retired skins only appear for the players who own them.
            .filter((skin) => skin && skin.id && getCharacter(skin.characterId) && (isSkinOnSale(skin) || owned.has(skin.id)))
            .map((skin) => describeSkin(skin, profile));
        return { ok: true, blood: profile.blood || 0, skins, characters: await describeCharacters(user, profile) };
    };

    const loadUser = (req) => usersCollection.findOne({ username: req.authUser.username });

    router.get('/api/black-market', requireSession, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            const user = await loadUser(req);
            if (!user) return res.status(404).json({ error: 'User not found.' });
            return res.json(await buildPayload(user));
        } catch (error) {
            console.error('Black Market load error:', error);
            return res.status(500).json({ error: 'Unable to load the Black Market.' });
        }
    });

    router.post('/api/black-market/purchase', requireSession, async (req, res) => {
        try {
            const skinId = String(req.body?.skinId || '').trim();
            if (!SAFE_ID.test(skinId)) return res.status(400).json({ error: 'Pick a skin to buy.' });
            const skin = await skinsService.findSkin(skinId);
            if (!skin || !isSkinOnSale(skin) || !getCharacter(skin.characterId)) {
                return res.status(404).json({ error: 'That skin is no longer sold in the Black Market.' });
            }
            const user = await loadUser(req);
            if (!user) return res.status(404).json({ error: 'User not found.' });
            const profile = normalizeUserProfile(user);
            if ((profile.inventory?.skins || []).includes(skinId)) {
                return res.status(400).json({ error: 'You already own this skin.' });
            }
            const price = Math.max(0, Number(skin.price) || 0);
            if ((profile.blood || 0) < price) {
                return res.status(400).json({ error: `Not enough Blood. ${skin.name} costs ${price} Blood.` });
            }
            // Balance and ownership are guarded in the write itself so a double-click cannot double-spend.
            const balanceGuard = price > 0 ? { 'profile.blood': { $gte: price } } : {};
            const result = await usersCollection.updateOne(
                { _id: user._id, ...balanceGuard, 'profile.inventory.skins': { $ne: skinId } },
                {
                    $inc: { 'profile.blood': -price },
                    $addToSet: { 'profile.inventory.skins': skinId },
                    $push: { bloodLedger: { $each: [{ at: new Date(), amount: -price, reason: `Bought ${skin.name}`, skinId }], $slice: -LEDGER_LIMIT } },
                    $set: { updatedAt: new Date() },
                }
            );
            if (result.modifiedCount !== 1) {
                return res.status(409).json({ error: 'Your Blood or skins changed. Refresh the Black Market and try again.' });
            }
            const updated = await usersCollection.findOne({ _id: user._id });
            return res.json({ ...(await buildPayload(updated)), purchased: { id: skin.id, name: skin.name, price } });
        } catch (error) {
            console.error('Black Market purchase error:', error);
            return res.status(500).json({ error: 'Unable to complete the purchase.' });
        }
    });

    router.post('/api/black-market/buy-character', requireSession, async (req, res) => {
        try {
            const characterId = String(req.body?.characterId || '').trim();
            const entry = SAFE_ID.test(characterId) ? findBlackMarketCharacter(characterId) : null;
            const character = entry ? getCharacter(entry.characterId) : null;
            if (!entry || !character) {
                return res.status(404).json({ error: 'That character is not sold in the Black Market.' });
            }
            const user = await loadUser(req);
            if (!user) return res.status(404).json({ error: 'User not found.' });
            const profile = normalizeUserProfile(user);
            const access = await getCharacterAccess(user, profile, entry.characterId);
            if (access.hidden) {
                return res.status(404).json({ error: 'That character is not sold in the Black Market.' });
            }
            const name = character.name || entry.characterId;
            if (access.unlocked) return res.status(400).json({ error: `${name} is already in your roster.` });
            const price = entry.price;
            if ((profile.blood || 0) < price) {
                return res.status(400).json({ error: `Not enough Blood. ${name} costs ${price} Blood.` });
            }
            const balanceGuard = price > 0 ? { 'profile.blood': { $gte: price } } : {};
            const result = await usersCollection.updateOne(
                { _id: user._id, ...balanceGuard, 'profile.missions.unlockedCharacterIds': { $ne: entry.characterId } },
                {
                    $inc: { 'profile.blood': -price },
                    $addToSet: { 'profile.missions.unlockedCharacterIds': entry.characterId },
                    $push: { bloodLedger: { $each: [{ at: new Date(), amount: -price, reason: `Bought ${name}`, characterId: entry.characterId }], $slice: -LEDGER_LIMIT } },
                    $set: { updatedAt: new Date() },
                }
            );
            if (result.modifiedCount !== 1) {
                return res.status(409).json({ error: 'Your Blood or roster changed. Refresh the Black Market and try again.' });
            }
            const updated = await usersCollection.findOne({ _id: user._id });
            return res.json({
                ...(await buildPayload(updated)),
                purchased: { characterId: entry.characterId, name, price },
                unlockedCharacterIds: normalizeUserProfile(updated).missions?.unlockedCharacterIds || [],
            });
        } catch (error) {
            console.error('Black Market character purchase error:', error);
            return res.status(500).json({ error: 'Unable to complete the purchase.' });
        }
    });

    // Wear an owned skin on its character, or send an empty skinId to go back to the original look.
    router.post('/api/black-market/equip', requireSession, async (req, res) => {
        try {
            const characterId = String(req.body?.characterId || '').trim();
            const skinId = String(req.body?.skinId || '').trim();
            if (!SAFE_ID.test(characterId) || !getCharacter(characterId)) {
                return res.status(400).json({ error: 'Pick a character.' });
            }
            const user = await loadUser(req);
            if (!user) return res.status(404).json({ error: 'User not found.' });
            const profile = normalizeUserProfile(user);
            const path = `profile.equippedSkins.${characterId}`;
            let message;
            if (!skinId) {
                await usersCollection.updateOne({ _id: user._id }, { $unset: { [path]: '' }, $set: { updatedAt: new Date() } });
                message = `${getCharacter(characterId).name || 'This character'} is back to their original look.`;
            } else {
                if (!SAFE_ID.test(skinId)) return res.status(400).json({ error: 'Pick a skin.' });
                const skin = await skinsService.findSkin(skinId);
                if (!skin) return res.status(404).json({ error: 'That skin no longer exists.' });
                if (skin.characterId !== characterId) return res.status(400).json({ error: 'That skin is for a different character.' });
                if (!(profile.inventory?.skins || []).includes(skinId)) return res.status(403).json({ error: 'You do not own this skin.' });
                await usersCollection.updateOne({ _id: user._id }, { $set: { [path]: skinId, updatedAt: new Date() } });
                message = `Equipped ${skin.name}. It shows in your next battle.`;
            }
            const updated = await usersCollection.findOne({ _id: user._id });
            const payload = await buildPayload(updated);
            const equippedId = normalizeUserProfile(updated).equippedSkins?.[characterId] || '';
            const equippedSkin = equippedId ? await skinsService.findSkin(equippedId) : null;
            return res.json({ ...payload, message, characterId, equipped: skinView(equippedSkin) });
        } catch (error) {
            console.error('Black Market equip error:', error);
            return res.status(500).json({ error: 'Unable to change that skin.' });
        }
    });

    return router;
};
