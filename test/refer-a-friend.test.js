const test = require('node:test');
const assert = require('node:assert/strict');

const { createReferralService, normalizeReferralCode, REFERRAL_RULES } = require('../services/referrals');
const createBlackMarketRouter = require('../routes/blackMarket.js');
const createCharacterPurchasesRouter = require('../routes/characterPurchases');
const createDailySpinRouter = require('../routes/dailySpin.js');
const createSkinsService = require('../services/skinsService.js');
const { createCharacterRankAccessService } = require('../services/characterRankAccess');
const server = require('../server.js');

// ---------- an in-memory users collection with the MongoDB operators these features use ----------

const getPath = (obj, path) => path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), obj);
const parentOf = (obj, path) => {
    const keys = path.split('.');
    const last = keys.pop();
    return [keys.reduce((value, key) => (value[key] = value[key] || {}), obj), last];
};
const same = (a, b) => (a && b && typeof a === 'object' ? String(a) === String(b) : a === b);
const matches = (doc, filter) => Object.entries(filter).every(([path, condition]) => {
    const value = getPath(doc, path);
    if (condition && typeof condition === 'object' && !Array.isArray(condition) && Object.keys(condition).some((key) => key.startsWith('$'))) {
        if ('$exists' in condition && (value !== undefined) !== condition.$exists) return false;
        if ('$ne' in condition && (Array.isArray(value) ? value.includes(condition.$ne) : same(value, condition.$ne))) return false;
        if ('$lt' in condition && !(Number(value) < condition.$lt)) return false;
        if ('$gte' in condition && !(Number(value) >= condition.$gte)) return false;
        return true;
    }
    return same(value, condition);
});
const apply = (doc, update) => {
    for (const [path, value] of Object.entries(update.$set || {})) { const [p, k] = parentOf(doc, path); p[k] = value; }
    for (const [path, value] of Object.entries(update.$inc || {})) { const [p, k] = parentOf(doc, path); p[k] = (Number(p[k]) || 0) + value; }
    for (const [path, value] of Object.entries(update.$addToSet || {})) { const [p, k] = parentOf(doc, path); p[k] = Array.from(new Set([...(p[k] || []), value])); }
    for (const [path, value] of Object.entries(update.$push || {})) { const [p, k] = parentOf(doc, path); p[k] = [...(p[k] || []), ...value.$each].slice(value.$slice); }
};

function memoryUsers(docs) {
    return {
        docs,
        async findOne(filter) { return docs.find((doc) => matches(doc, filter)) || null; },
        async updateOne(filter, update) {
            const doc = docs.find((entry) => matches(entry, filter));
            if (!doc) return { modifiedCount: 0 };
            apply(doc, update);
            return { modifiedCount: 1 };
        },
        async findOneAndUpdate(filter, update) {
            const doc = docs.find((entry) => matches(entry, filter));
            if (!doc) return null;
            apply(doc, update);
            return JSON.parse(JSON.stringify(doc));
        },
        find(filter) {
            const found = docs.filter((doc) => matches(doc, filter));
            const cursor = { sort: () => cursor, limit: () => cursor, toArray: async () => found };
            return cursor;
        },
    };
}

function setup({ now = new Date('2026-12-05T12:00:00Z') } = {}) {
    const users = memoryUsers([
        { _id: 'u-host', username: 'Kakashi', profile: { blood: 0 } },
    ]);
    let clock = now;
    let roll = 0;
    const service = createReferralService({
        getUsersCollection: () => users,
        now: () => clock,
        randomInt: (max) => (roll++ * 7) % max,
    });
    const signUp = async (username, code) => {
        const referral = await service.resolveSignupReferral(code);
        const doc = { _id: `u-${username}`, username, profile: { blood: 0 }, ...(referral ? { referral } : {}) };
        users.docs.push(doc);
        return doc;
    };
    const playBattles = async (username, count, { mode = 'quick', turns = 6 } = {}) => {
        let last = null;
        for (let i = 0; i < count; i += 1) last = await service.recordBattle({ mode, username, turns });
        return last;
    };
    return { users, service, signUp, playBattles, setNow: (date) => { clock = date; } };
}

const userNamed = (users, username) => users.docs.find((doc) => doc.username === username);

// ---------- referral rules ----------

test('a player gets one stable, readable referral code', async () => {
    const { users, service } = setup();
    const host = userNamed(users, 'Kakashi');
    const code = await service.ensureCode(host);
    assert.equal(normalizeReferralCode(code), code);
    assert.ok(!/[01OIL]/.test(code), 'no look-alike characters');
    assert.equal(await service.ensureCode(userNamed(users, 'Kakashi')), code);
    assert.equal(normalizeReferralCode(code.toLowerCase()), code, 'codes are not case sensitive');
    assert.equal(normalizeReferralCode('nope'), '');
});

test('a friend who signs up through the link and finishes 10 battles pays 1 Blood to both', async () => {
    const { users, service, signUp, playBattles } = setup();
    const code = await service.ensureCode(userNamed(users, 'Kakashi'));
    const friend = await signUp('Naruto', code);
    assert.equal(friend.referral.referrerUsername, 'Kakashi');
    assert.equal(friend.referral.status, 'pending');

    const ninth = await playBattles('Naruto', 9);
    assert.deepEqual(ninth, { battles: 9, paid: false });
    assert.equal(userNamed(users, 'Naruto').profile.blood, 0);

    const tenth = await playBattles('Naruto', 1);
    assert.equal(tenth.paid, true);
    assert.equal(tenth.referrerPaid, true);
    assert.equal(userNamed(users, 'Naruto').profile.blood, 1);
    assert.equal(userNamed(users, 'Kakashi').profile.blood, 1);
    assert.match(userNamed(users, 'Kakashi').bloodLedger.at(-1).reason, /Naruto finished 10 battles/);

    // More battles never pay again.
    assert.equal(await playBattles('Naruto', 5), null);
    assert.equal(userNamed(users, 'Naruto').profile.blood, 1);
    assert.equal(userNamed(users, 'Kakashi').profile.blood, 1);

    const page = await service.describe(userNamed(users, 'Kakashi'));
    assert.equal(page.code, code);
    assert.deepEqual(page.totals, { joined: 1, paid: 1, bloodEarned: 1, paidThisMonth: 1, monthlyRemaining: 9 });
    assert.equal(page.friends[0].username, 'Naruto');
    assert.equal(page.friends[0].status, 'paid');
    assert.equal(page.friends[0].battles, 10);
});

test('only ladder and quick battles of at least 3 turns count; private, war, tower and training do not', async () => {
    const { users, service, signUp, playBattles } = setup();
    const code = await service.ensureCode(userNamed(users, 'Kakashi'));
    await signUp('Sakura', code);
    for (const mode of ['private', 'war', 'tower', 'training']) {
        assert.equal(await service.recordBattle({ mode, username: 'Sakura', turns: 8 }), null);
    }
    assert.equal(await playBattles('Sakura', 4, { turns: 2 }), null, 'an instant surrender does not count');
    await playBattles('Sakura', 3, { mode: 'ladder' });
    await playBattles('Sakura', 3, { mode: 'quick', turns: 3 });
    assert.equal(userNamed(users, 'Sakura').referral.battles, 6);
});

test('an unknown code is ignored at sign-up and players without a referral are never paid', async () => {
    const { users, signUp, playBattles } = setup();
    const stranger = await signUp('Sasuke', 'ZZZZZZZZ');
    assert.equal(stranger.referral, undefined);
    assert.equal(await playBattles('Sasuke', 12), null);
    assert.equal(userNamed(users, 'Sasuke').profile.blood, 0);
});

test('the referrer is paid for 10 friends a month; later friends are still paid; the cap resets next month', async () => {
    const { users, service, signUp, playBattles, setNow } = setup();
    const code = await service.ensureCode(userNamed(users, 'Kakashi'));
    for (let i = 0; i < REFERRAL_RULES.referrerMonthlyCap + 1; i += 1) {
        await signUp(`Genin${i}`, code);
        await playBattles(`Genin${i}`, 10);
    }
    assert.equal(userNamed(users, 'Kakashi').profile.blood, 10);
    const capped = userNamed(users, 'Genin10');
    assert.equal(capped.profile.blood, 1, 'the friend past the cap still gets their Blood');
    assert.equal(capped.referral.referrerPaid, false);
    assert.equal((await service.describe(userNamed(users, 'Kakashi'))).totals.monthlyRemaining, 0);

    setNow(new Date('2027-01-02T09:00:00Z'));
    await signUp('January', code);
    await playBattles('January', 10);
    assert.equal(userNamed(users, 'Kakashi').profile.blood, 11);
    assert.equal(userNamed(users, 'Kakashi').referralStats.paidThisMonth, 1);
});

// ---------- Kurama in the Black Market ----------

const KURAMA = { characterId: 'kurama', name: 'Kurama', facePicture: 'kurama.png', characterdeescription: 'The Nine-Tailed Fox.', skills: [] };

function blackMarket(profile, { hidden = false } = {}) {
    const users = memoryUsers([{ _id: 'u1', username: 'Shino', profile: JSON.parse(JSON.stringify(profile)) }]);
    const router = createBlackMarketRouter({
        usersCollection: users,
        skinsService: createSkinsService({ getAppState: () => ({ findOne: async () => null, updateOne: async () => ({}) }) }),
        normalizeUserProfile: (doc) => server.normalizeUserProfile(doc),
        getCharacter: (characterId) => (characterId === 'kurama' ? KURAMA : null),
        getCharacterAccess: async (_user, userProfile, characterId) => ({
            hidden,
            unlocked: (userProfile.missions?.unlockedCharacterIds || []).includes(characterId),
        }),
        requireSession: (req, res, next) => next(),
    });
    const call = async (method, path, body) => {
        const layer = router.stack.find((entry) => entry.route && entry.route.path === path && entry.route.methods[method]);
        const result = { status: 200, body: null };
        const res = { set() { return res; }, status(code) { result.status = code; return res; }, json(data) { result.body = data; return res; } };
        await layer.route.stack.at(-1).handle({ body, authUser: { username: 'Shino' } }, res);
        return result;
    };
    return { user: users.docs[0], call };
}

test('Kurama is sold in the Black Market for 1 Blood and joins the roster', async () => {
    const { user, call } = blackMarket({ blood: 1 });
    const listing = await call('get', '/api/black-market');
    assert.deepEqual(listing.body.characters, [{
        characterId: 'kurama', name: 'Kurama', description: 'The Nine-Tailed Fox.', facePicture: 'kurama.png', price: 1, owned: false,
    }]);

    const bought = await call('post', '/api/black-market/buy-character', { characterId: 'kurama' });
    assert.equal(bought.status, 200);
    assert.equal(bought.body.blood, 0);
    assert.ok(bought.body.unlockedCharacterIds.includes('kurama'));
    assert.equal(bought.body.characters[0].owned, true);
    assert.equal(user.profile.blood, 0);
    assert.equal(user.bloodLedger.at(-1).reason, 'Bought Kurama');

    const again = await call('post', '/api/black-market/buy-character', { characterId: 'kurama' });
    assert.equal(again.status, 400);
    assert.match(again.body.error, /already in your roster/);
    assert.equal(user.profile.blood, 0);
});

test('Kurama needs the Blood, and stays off the Black Market while Character Access hides him', async () => {
    const poor = blackMarket({ blood: 0 });
    const refused = await poor.call('post', '/api/black-market/buy-character', { characterId: 'kurama' });
    assert.equal(refused.status, 400);
    assert.match(refused.body.error, /Not enough Blood/);

    const hidden = blackMarket({ blood: 5 }, { hidden: true });
    assert.deepEqual((await hidden.call('get', '/api/black-market')).body.characters, []);
    assert.equal((await hidden.call('post', '/api/black-market/buy-character', { characterId: 'kurama' })).status, 404);
    assert.equal((await hidden.call('post', '/api/black-market/buy-character', { characterId: 'uzumaki-naruto' })).status, 404);
});

test('Kurama cannot be bought with Ryo', async () => {
    const user = { _id: 'p1', username: 'P', profile: { ryo: 999999, missions: { unlockedCharacterIds: [] } } };
    const router = createCharacterPurchasesRouter({
        usersCollection: { findOne: async () => user, updateOne: async () => ({ modifiedCount: 1 }) },
        requireSession: (_req, _res, next) => next(),
        normalizeUserProfile: (entry) => entry.profile,
        getMissionLockedCharacterIds: async () => new Set(['kurama']),
        getStoredMissionCatalog: async () => [],
        characterService: { getCharacters: () => [{ characterId: 'kurama', name: 'Kurama' }] },
        profileHasUnlockedCharacter: () => false,
        getCharacterPriceForMissionId: () => 5000,
        normalizeCharacterId: (id) => id,
        normalizeMissionState: (state) => state,
        normalizeMissionProgressEntry: (entry) => entry,
    });
    const handler = router.stack.find((layer) => layer.route?.path === '/api/characters/buy-direct').route.stack.at(-1).handle;
    let result;
    const res = { status(code) { this.code = code; return this; }, json(body) { result = { status: this.code || 200, body }; return this; } };
    await handler({ authUser: { username: 'P' }, body: { characterId: 'kurama' } }, res);
    assert.equal(result.status, 400);
    assert.match(result.body.error, /Black Market/);
    assert.equal(user.profile.ryo, 999999);
});

test('the prize wheel never hands out Kurama', async () => {
    const user = { _id: 'u1', username: 'Neji', profile: { ryo: 0, missions: { unlockedCharacterIds: [] } } };
    const router = createDailySpinRouter({
        usersCollection: memoryUsers([user]),
        normalizeUserProfile: (doc) => doc.profile,
        cosmeticsService: { loadCatalog: async () => ({ avatars: [], borders: [], titles: [] }) },
        characterService: { getCharacters: () => [{ characterId: 'kurama', name: 'Kurama' }] },
        getCharacterAvailability: () => ({ hidden: false, unlocked: false }),
        randomInt: () => 0,
        now: () => new Date('2026-12-02T10:00:00Z'),
    });
    const layer = router.stack.find((entry) => entry.route && entry.route.path === '/api/daily-spin' && entry.route.methods.get);
    let body;
    const res = { set() { return res; }, status() { return res; }, json(data) { body = data; return res; } };
    await layer.route.stack.at(-1).handle({ authUser: { username: 'Neji' } }, res);
    assert.equal(body.wheel.find((slice) => slice.id === 'character').exhausted, true);
});

test('Kurama stays locked for players who have not bought him', async () => {
    const { getMissionLockedCharacterIds, getCharacterAvailability } = server;
    const lockedCharacterIds = await getMissionLockedCharacterIds();
    assert.ok(lockedCharacterIds.has('kurama'));
    const access = (unlockedCharacterIds) => getCharacterAvailability({
        policies: {}, user: { role: 'player' }, characterId: 'kurama', lockedCharacterIds,
        profile: { missions: { unlockedCharacterIds } },
    });
    assert.equal(access([]).unlocked, false);
    assert.equal(access([]).hidden, false);
    assert.equal(access(['kurama']).unlocked, true);
});

test('Character Access version 4 makes Kurama visible once, and an admin can hide him again', async () => {
    const documents = new Map();
    const collection = {
        async findOne({ key }) { return documents.get(key) || null; },
        async updateOne({ key }, { $set }) { documents.set(key, $set); },
    };
    const service = createCharacterRankAccessService({
        getCollection: () => collection,
        getCharacters: () => [{ characterId: 'kurama' }, { characterId: 'yamanaka-ino' }, { characterId: 'nara-shikamaru' }],
    });
    await collection.updateOne({ key: 'character_rank_access' }, { $set: {
        key: 'character_rank_access', version: 3, policies: {
            kurama: { player: { visibility: 'hidden', unlock: 'inherit' } },
            'yamanaka-ino': { player: { visibility: 'hidden', unlock: 'inherit' } },
        },
    } });
    const policies = await service.getPolicies();
    assert.equal(policies.kurama, undefined, 'Kurama is visible to Members');
    assert.deepEqual(policies['yamanaka-ino'].player, { visibility: 'hidden', unlock: 'inherit' },
        'the version 3 Ino change does not run again');
    await service.savePolicies({ kurama: { player: { visibility: 'hidden', unlock: 'inherit' } } }, 'Admin');
    assert.equal((await service.getPolicies()).kurama.player.visibility, 'hidden');
});
