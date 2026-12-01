const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const makeAdminRouter = require('../routes/admin');
const makeAdminSkinsRouter = require('../routes/adminSkins');
const createSkinsService = require('../services/skinsService');
const supporters = require('../services/supporters');
const server = require('../server.js');

async function withApp(router, run) {
    const app = express();
    app.use(express.json());
    app.use('/api/admin', router);
    const instance = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
    try {
        await run(`http://127.0.0.1:${instance.address().port}/api/admin`);
    } finally {
        await new Promise((resolve) => instance.close(resolve));
    }
}

const json = (method, body, role = 'admin') => ({
    method, headers: { 'content-type': 'application/json', 'x-role': role }, body: JSON.stringify(body),
});

function accountHarness(initialProfile) {
    const user = { _id: 'u1', username: 'Hinata', email: 'h@example.com', role: 'player', profile: initialProfile };
    const usersCollection = {
        findOne: async (query) => (query._id === user._id || query.username === user.username ? JSON.parse(JSON.stringify(user)) : null),
        updateOne: async (filter, update) => {
            if (filter['profile.blood'] && !((user.profile.blood || 0) >= filter['profile.blood'].$gte)) return { modifiedCount: 0 };
            if (update.$inc) user.profile.blood = (user.profile.blood || 0) + update.$inc['profile.blood'];
            if (update.$push) user.bloodLedger = [...(user.bloodLedger || []), ...update.$push.bloodLedger.$each].slice(-50);
            Object.entries(update.$set || {}).forEach(([key, value]) => { if (key !== 'updatedAt') user[key] = value; });
            return { modifiedCount: 1, matchedCount: 1 };
        },
    };
    const router = makeAdminRouter({
        requireSession: (req, _res, next) => { req.authUser = { username: 'Admin', role: req.get('x-role') || 'admin' }; next(); },
        usersCollection,
        normalizeUserProfile: (value) => server.normalizeUserProfile(value),
        serializeAdminUserDocument: (value) => ({ username: value.username, email: value.email, role: value.role, supporter: supporters.serializeSupporter(value), profile: server.normalizeUserProfile(value) }),
    });
    return { user, router };
}

test('admins give and take back Blood; it is logged and can never go below zero', async () => {
    const { user, router } = accountHarness({ blood: 2 });
    await withApp(router, async (base) => {
        const given = await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: 5, note: 'December Jonin reward' }));
        assert.equal(given.status, 200);
        const body = await given.json();
        assert.equal(body.blood, 7);
        assert.equal(body.bloodLedger[0].reason, 'December Jonin reward');
        assert.equal(body.bloodLedger[0].by, 'Admin');

        const tooMuch = await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: -8 }));
        assert.equal(tooMuch.status, 409);
        assert.equal(user.profile.blood, 7);
        assert.equal((await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: -7 }))).status, 200);
        assert.equal(user.profile.blood, 0);

        assert.equal((await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: 1.5 }))).status, 400);
        assert.equal((await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: 0 }))).status, 400);
        assert.equal((await fetch(`${base}/users/Hinata/blood`, json('POST', { amount: 5 }, 'moderator'))).status, 403);
        assert.equal((await fetch(`${base}/users/Nobody/blood`, json('POST', { amount: 5 }))).status, 404);
    });
});

test('saving an account sets the supporter tier and title but never rolls back Blood or skins', async () => {
    const { user, router } = accountHarness({ blood: 9, inventory: { skins: ['skin_movie'] }, equippedSkins: { 'uzumaki-naruto': 'skin_movie' } });
    await withApp(router, async (base) => {
        // The admin's document is stale: it still shows no Blood and no skins.
        const stale = { username: 'Hinata', email: 'h@example.com', role: 'player', supporter: { tier: 'jonin' },
            profile: { blood: 0, inventory: { skins: [] }, equippedSkins: {}, equippedTitle: '  The  Byakugan Princess ' } };
        const saved = await fetch(`${base}/users/Hinata`, json('PUT', stale));
        assert.equal(saved.status, 200);
        assert.equal(user.supporter.tier, 'jonin');
        assert.equal(user.profile.equippedTitle, 'The Byakugan Princess');
        assert.equal(user.profile.blood, 9);
        assert.deepEqual(user.profile.inventory.skins, ['skin_movie']);
        assert.deepEqual(user.profile.equippedSkins, { 'uzumaki-naruto': 'skin_movie' });

        const cleared = await fetch(`${base}/users/Hinata`, json('PUT', { ...stale, supporter: { tier: '' }, profile: { equippedTitle: '' } }));
        assert.equal(cleared.status, 200);
        assert.equal(user.supporter.tier, '');
        assert.equal(user.profile.equippedTitle, '');

        assert.equal((await fetch(`${base}/users/Hinata`, json('PUT', { ...stale, supporter: { tier: 'hokage' } }))).status, 400);
        assert.equal((await fetch(`${base}/users/Hinata`, json('PUT', { ...stale, profile: { equippedTitle: 'x'.repeat(41) } }))).status, 400);
    });
});

test('supporter tiers rank Genin through Kage; Jonin and up play early access', () => {
    assert.equal(supporters.getSupporterTier({ supporter: { tier: 'Kage' } }), 'kage');
    assert.equal(supporters.getSupporterTier({ role: 'admin' }), '');
    assert.equal(supporters.getSupporterTier('sannin'), 'sannin');
    assert.equal(supporters.hasSupporterTier({ supporter: { tier: 'jonin' } }, 'jonin'), true);
    assert.equal(supporters.hasSupporterTier({ supporter: { tier: 'chunin' } }, 'jonin'), false);
    assert.equal(supporters.hasSupporterTier({}, 'genin'), false);
    assert.deepEqual(server.serializeUserForClient({ username: 'a', supporter: { tier: 'genin' } }).supporter, { tier: 'genin', label: 'Genin' });
});

test('early access characters: Jonin+ supporters may field them in quick and private battles only', async () => {
    const characters = require('../data/characters');
    const early = characters[0];
    const policies = { [early.characterId]: { player: { visibility: 'early_access', unlock: 'inherit' } } };
    server.__setTestCharacters(characters);
    server.__setTestAppStateCollection({
        async findOne(query) { return query.key === 'character_rank_access' ? { key: query.key, version: 2, policies } : null; },
        async updateOne() { return { matchedCount: 1 }; },
    });
    const access = (supporter) => server.getCharacterAvailability({
        policies, user: { role: 'player', supporter }, profile: {}, characterId: early.characterId, lockedCharacterIds: new Set(),
    });
    assert.equal(access({ tier: 'jonin' }).unlocked, true);
    assert.equal(access({ tier: 'kage' }).unlocked, true);
    assert.equal(access({ tier: 'chunin' }).hidden, true);
    assert.equal(access(undefined).hidden, true);

    // Everyone else meets them nowhere: bots, the Tower and public queues treat them as hidden.
    assert.ok((await server.getPlayerHiddenCharacterIds()).has(early.characterId));
    const earlyIds = await server.getEarlyAccessCharacterIds();
    assert.deepEqual([...earlyIds], [early.characterId]);
    const team = [0, 1, 2];
    assert.equal(server.earlyAccessModeRefusal(team, 'quick', earlyIds), '');
    assert.equal(server.earlyAccessModeRefusal(team, 'private', earlyIds), '');
    assert.match(server.earlyAccessModeRefusal(team, 'ladder', earlyIds), /early access.*quick and private/);
    assert.match(server.earlyAccessModeRefusal(team, 'war', earlyIds), /early access/);
    assert.equal(server.earlyAccessModeRefusal([1, 2, 3], 'ladder', earlyIds), '');
});

test('supporters-only news is readable by supporters of any tier and staff, nobody else', () => {
    assert.equal(server.canReadSupporterNews(null), false);
    assert.equal(server.canReadSupporterNews({ role: 'player' }), false);
    assert.equal(server.canReadSupporterNews({ role: 'player', supporter: { tier: 'genin' } }), true);
    assert.equal(server.canReadSupporterNews({ role: 'moderator' }), true);
    assert.equal(server.serializeNewsPost({ title: 'Teaser', supportersOnly: true }).supportersOnly, true);
    assert.equal(server.serializeNewsPost({ title: 'Patch notes' }).supportersOnly, false);
});

test('ACP skins: admins only, real characters and skills, owned skins retire instead of deleting', async () => {
    const docs = new Map();
    const appState = {
        async findOne({ key }) { return docs.get(key) || null; },
        async updateOne({ key }, { $set }) { docs.set(key, { ...(docs.get(key) || {}), ...$set }); },
    };
    const owners = {};
    const router = makeAdminSkinsRouter({
        requireSession: (req, _res, next) => { req.authUser = { username: 'Admin', role: req.get('x-role') || 'admin' }; next(); },
        skinsService: createSkinsService({ getAppState: () => appState }),
        usersCollection: { aggregate: () => ({ toArray: async () => Object.entries(owners).map(([id, count]) => ({ _id: id, count })) }) },
        inspectRemoteImage: async (url) => (url.includes('wide') ? { width: 200, height: 100, format: 'png' } : { width: 120, height: 120, format: url.endsWith('.gif') ? 'gif' : 'png' }),
        getCharacters: () => [{ characterId: 'uzumaki-naruto', name: 'Uzumaki Naruto', facePicture: 'n.png', skills: [{ id: 'rasengan', name: 'Rasengan', skillimage: 'r.png' }] }],
    });
    await withApp(router, async (base) => {
        assert.equal((await fetch(`${base}/skins`, { headers: { 'x-role': 'moderator' } })).status, 403);
        const draft = { characterId: 'uzumaki-naruto', name: 'Naruto (The Movie)', price: 3, status: 'live',
            facePicture: 'https://i.imgur.com/movie01.png', skillImages: { rasengan: 'https://i.imgur.com/rasen01.gif' } };
        const created = await fetch(`${base}/skins`, json('POST', draft));
        assert.equal(created.status, 200);
        const skin = (await created.json()).skin;
        assert.match(skin.id, /^skin_naruto-the-movie_/);
        assert.equal(skin.skillImages.rasengan, 'https://i.imgur.com/rasen01.gif');

        assert.equal((await fetch(`${base}/skins`, json('POST', draft))).status, 400, 'names are unique');
        const wide = await fetch(`${base}/skins`, json('POST', { ...draft, name: 'Wide', facePicture: 'https://i.imgur.com/wide001.png' }));
        assert.equal(wide.status, 400);
        assert.match((await wide.json()).error, /square/);
        assert.equal((await fetch(`${base}/skins`, json('POST', { ...draft, name: 'Ghost', skillImages: { chidori: 'https://i.imgur.com/aaaaaaa.png' } }))).status, 400);

        owners[skin.id] = 2;
        assert.equal((await fetch(`${base}/skins/${skin.id}`, { method: 'DELETE', headers: { 'x-role': 'admin' } })).status, 409);
        assert.equal((await fetch(`${base}/skins/${skin.id}`, json('PATCH', { status: 'draft' }))).status, 409);
        const retired = await fetch(`${base}/skins/${skin.id}`, json('PATCH', { status: 'retired' }));
        assert.equal(retired.status, 200);
        assert.equal((await retired.json()).skin.status, 'retired');
        delete owners[skin.id];
        assert.equal((await fetch(`${base}/skins/${skin.id}`, { method: 'DELETE', headers: { 'x-role': 'admin' } })).status, 200);
    });
});
