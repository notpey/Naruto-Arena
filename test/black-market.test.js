const test = require('node:test');
const assert = require('node:assert/strict');

const createBlackMarketRouter = require('../routes/blackMarket.js');
const createSkinsService = require('../services/skinsService.js');
const skinRules = require('../services/skinRules.js');
const server = require('../server.js');

const NARUTO = {
    characterId: 'uzumaki-naruto',
    name: 'Uzumaki Naruto',
    facePicture: 'naruto.png',
    skills: [
        { id: 'naruto-clones', name: 'Shadow Clones', skillimage: 'clones.png' },
        { id: 'naruto-rasengan', name: 'Rasengan', skillimage: 'rasengan.png' },
        { id: 'naruto-sage', name: 'Sage Rasengan', skillimage: 'sage.png', omitFromSelectionViewer: true },
    ],
};
const SASUKE = { characterId: 'uchiha-sasuke', name: 'Uchiha Sasuke', facePicture: 'sasuke.png', skills: [{ id: 'sasuke-chidori', name: 'Chidori', skillimage: 'chidori.png' }] };
const characters = { [NARUTO.characterId]: NARUTO, [SASUKE.characterId]: SASUKE };

const MOVIE = {
    id: 'skin_movie', name: 'Naruto (The Movie)', characterId: NARUTO.characterId, price: 3, status: 'live',
    facePicture: 'https://i.imgur.com/movie01.png', skillImages: { 'naruto-rasengan': 'https://i.imgur.com/rasen01.gif' },
};
const DRAFT = { ...MOVIE, id: 'skin_draft', name: 'Draft', status: 'draft' };
const RETIRED = { ...MOVIE, id: 'skin_retired', name: 'Old', status: 'retired' };
const SASUKE_SKIN = { id: 'skin_sasuke', name: 'Sasuke (Shippuden)', characterId: SASUKE.characterId, price: 2, status: 'live', facePicture: 'https://i.imgur.com/sasu001.png', skillImages: {} };

function memoryAppState(skins) {
    const docs = new Map([['black_market_skins', { key: 'black_market_skins', skins }]]);
    return {
        async findOne({ key }) { return docs.get(key) || null; },
        async updateOne({ key }, { $set }) { docs.set(key, { ...(docs.get(key) || {}), ...$set }); return { modifiedCount: 1 }; },
    };
}

// A users collection that applies the guarded updates the routes send, like MongoDB would.
function createHarness(profile, skins = [MOVIE, DRAFT, RETIRED, SASUKE_SKIN]) {
    const user = { _id: 'u1', username: 'Shino', profile: JSON.parse(JSON.stringify(profile)) };
    const getPath = (obj, path) => path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), obj);
    const parentOf = (obj, path) => {
        const keys = path.split('.');
        const last = keys.pop();
        return [keys.reduce((value, key) => (value[key] = value[key] || {}), obj), last];
    };
    const usersCollection = {
        findOne: async () => JSON.parse(JSON.stringify(user)),
        updateOne: async (filter, update) => {
            for (const [path, condition] of Object.entries(filter)) {
                if (path === '_id') continue;
                const value = getPath(user, path);
                if (condition.$gte !== undefined && !(Number(value) >= condition.$gte)) return { modifiedCount: 0 };
                if (condition.$ne !== undefined && (Array.isArray(value) ? value.includes(condition.$ne) : value === condition.$ne)) return { modifiedCount: 0 };
            }
            for (const [path, amount] of Object.entries(update.$inc || {})) {
                const [parent, key] = parentOf(user, path);
                parent[key] = (Number(parent[key]) || 0) + amount;
            }
            for (const [path, value] of Object.entries(update.$addToSet || {})) {
                const [parent, key] = parentOf(user, path);
                parent[key] = Array.from(new Set([...(parent[key] || []), value]));
            }
            for (const [path, value] of Object.entries(update.$push || {})) {
                const [parent, key] = parentOf(user, path);
                parent[key] = [...(parent[key] || []), ...value.$each].slice(value.$slice);
            }
            for (const [path, value] of Object.entries(update.$set || {})) {
                if (path === 'updatedAt') continue;
                const [parent, key] = parentOf(user, path);
                parent[key] = value;
            }
            for (const path of Object.keys(update.$unset || {})) {
                const [parent, key] = parentOf(user, path);
                delete parent[key];
            }
            return { modifiedCount: 1 };
        },
    };
    const router = createBlackMarketRouter({
        usersCollection,
        skinsService: createSkinsService({ getAppState: () => memoryAppState(skins) }),
        normalizeUserProfile: (doc) => server.normalizeUserProfile(doc),
        getCharacter: (characterId) => characters[characterId] || null,
        requireSession: (req, res, next) => next(),
    });
    const call = async (method, path, body) => {
        const layer = router.stack.find((entry) => entry.route && entry.route.path === path && entry.route.methods[method]);
        assert.ok(layer, `Missing route ${method.toUpperCase()} ${path}`);
        const result = { status: 200, body: null };
        const res = { set() { return res; }, status(code) { result.status = code; return res; }, json(data) { result.body = data; return res; } };
        const handlers = layer.route.stack;
        await handlers[handlers.length - 1].handle({ body, authUser: { username: 'Shino' } }, res);
        return result;
    };
    return { user, call };
}

test('the Black Market lists live skins, hides drafts, and shows retired skins only to owners', async () => {
    const { call } = createHarness({ blood: 5, inventory: { skins: ['skin_retired'] } });
    const { status, body } = await call('get', '/api/black-market');
    assert.equal(status, 200);
    assert.equal(body.blood, 5);
    assert.deepEqual(body.skins.map((skin) => skin.id).sort(), ['skin_movie', 'skin_retired', 'skin_sasuke']);
    const movie = body.skins.find((skin) => skin.id === 'skin_movie');
    assert.equal(movie.baseFacePicture, 'naruto.png');
    assert.equal(movie.facePicture, 'https://i.imgur.com/movie01.png');
    assert.deepEqual(movie.skills.map((skill) => [skill.id, skill.image, skill.reskinned]), [
        ['naruto-clones', 'clones.png', false],
        ['naruto-rasengan', 'https://i.imgur.com/rasen01.gif', true],
        ['naruto-sage', 'sage.png', false],
    ]);
    assert.equal(body.skins.find((skin) => skin.id === 'skin_retired').retired, true);
});

test('buying a skin spends Blood once, logs it, and refuses short balances and repeat buys', async () => {
    const { user, call } = createHarness({ blood: 4, ryo: 9999, inventory: {} });
    const bought = await call('post', '/api/black-market/purchase', { skinId: 'skin_movie' });
    assert.equal(bought.status, 200);
    assert.equal(user.profile.blood, 1);
    assert.equal(user.profile.ryo, 9999, 'Ryo is never touched');
    assert.deepEqual(user.profile.inventory.skins, ['skin_movie']);
    assert.equal(user.bloodLedger.at(-1).amount, -3);

    const again = await call('post', '/api/black-market/purchase', { skinId: 'skin_movie' });
    assert.equal(again.status, 400);
    const broke = await call('post', '/api/black-market/purchase', { skinId: 'skin_sasuke' });
    assert.equal(broke.status, 400);
    assert.match(broke.body.error, /Not enough Blood/);
    assert.equal(user.profile.blood, 1);
    assert.equal((await call('post', '/api/black-market/purchase', { skinId: 'skin_draft' })).status, 404);
    assert.equal((await call('post', '/api/black-market/purchase', { skinId: 'skin_retired' })).status, 404);
    assert.equal((await call('post', '/api/black-market/purchase', { skinId: '$where' })).status, 400);
});

test('two purchases racing for the last Blood only charge once', async () => {
    const { user, call } = createHarness({ blood: 3, inventory: {} });
    const results = await Promise.all([
        call('post', '/api/black-market/purchase', { skinId: 'skin_movie' }),
        call('post', '/api/black-market/purchase', { skinId: 'skin_movie' }),
    ]);
    assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
    assert.equal(user.profile.blood, 0);
    assert.deepEqual(user.profile.inventory.skins, ['skin_movie']);
});

test('only owned skins can be equipped, only on their own character, and can be taken off', async () => {
    const { user, call } = createHarness({ blood: 0, inventory: { skins: ['skin_movie'] } });
    assert.equal((await call('post', '/api/black-market/equip', { characterId: SASUKE.characterId, skinId: 'skin_sasuke' })).status, 403);
    assert.equal((await call('post', '/api/black-market/equip', { characterId: SASUKE.characterId, skinId: 'skin_movie' })).status, 400);
    assert.equal((await call('post', '/api/black-market/equip', { characterId: 'nobody', skinId: 'skin_movie' })).status, 400);

    const worn = await call('post', '/api/black-market/equip', { characterId: NARUTO.characterId, skinId: 'skin_movie' });
    assert.equal(worn.status, 200);
    assert.equal(user.profile.equippedSkins[NARUTO.characterId], 'skin_movie');
    assert.equal(worn.body.equipped.skinId, 'skin_movie');
    assert.equal(worn.body.skins.find((skin) => skin.id === 'skin_movie').equipped, true);

    const off = await call('post', '/api/black-market/equip', { characterId: NARUTO.characterId, skinId: '' });
    assert.equal(off.status, 200);
    assert.equal(off.body.equipped, null);
    assert.equal(user.profile.equippedSkins[NARUTO.characterId], undefined);
});

test('profiles keep Blood, owned skins and equipped skins through normalization', () => {
    const profile = server.normalizeUserProfile({ profile: {
        blood: 7.4, inventory: { skins: ['skin_movie'] },
        equippedSkins: { 'uzumaki-naruto': 'skin_movie', 'bad.key': 'x', 'uchiha-sasuke': { $gt: '' } },
    } });
    assert.equal(profile.blood, 7);
    assert.deepEqual(profile.inventory.skins, ['skin_movie']);
    assert.deepEqual(profile.equippedSkins, { 'uzumaki-naruto': 'skin_movie' });
    assert.equal(server.normalizeUserProfile({ profile: { blood: -3 } }).blood, 0);
});

test('skin validation: a real character, Imgur links (GIFs welcome), its own skills only, a Blood price', () => {
    const find = (id) => characters[id] || null;
    const ok = skinRules.validateSkinInput({
        characterId: NARUTO.characterId, name: '  Naruto   (The Movie) ', price: 3, status: 'live',
        facePicture: 'https://imgur.com/movie01', skillImages: { 'naruto-rasengan': 'https://i.imgur.com/rasen01.gif', 'naruto-clones': '' },
    }, null, find);
    assert.deepEqual(ok.errors, []);
    assert.equal(ok.skin.name, 'Naruto (The Movie)');
    assert.equal(ok.skin.facePicture, 'https://i.imgur.com/movie01.png');
    assert.deepEqual(ok.skin.skillImages, { 'naruto-rasengan': 'https://i.imgur.com/rasen01.gif' });

    assert.match(skinRules.validateSkinInput({ characterId: 'nobody', name: 'x', price: 1 }, null, find).errors[0], /Pick the character/);
    const bad = skinRules.validateSkinInput({
        characterId: NARUTO.characterId, name: '', price: 1001, status: 'sold',
        facePicture: 'https://example.com/a.png', skillImages: { 'sasuke-chidori': 'https://i.imgur.com/aaaaaaa.png' },
    }, null, find);
    assert.equal(bad.errors.length, 5);

    // The character is fixed once a skin exists.
    const moved = skinRules.validateSkinInput({ characterId: SASUKE.characterId, name: 'Moved' }, MOVIE, find);
    assert.equal(moved.skin.characterId, NARUTO.characterId);

    assert.deepEqual(skinRules.checkSkinImage({ width: 120, height: 120, format: 'gif' }).errors, []);
    assert.match(skinRules.checkSkinImage({ width: 120, height: 90, format: 'gif' }).errors[0], /square/);
    assert.match(skinRules.checkSkinImage({ width: 40, height: 40, format: 'png' }).errors[0], /at least/);
});

test('a skin only swaps pictures: names, effects and costs are untouched', () => {
    const drawn = skinRules.applySkinToCharacter(NARUTO, skinRules.skinView(MOVIE));
    assert.equal(drawn.facePicture, 'https://i.imgur.com/movie01.png');
    assert.equal(drawn.baseFacePicture, 'naruto.png');
    assert.deepEqual(drawn.skin, { id: 'skin_movie', name: 'Naruto (The Movie)' });
    assert.equal(drawn.skills[1].skillimage, 'https://i.imgur.com/rasen01.gif');
    assert.equal(drawn.skills[1].baseSkillimage, 'rasengan.png');
    assert.equal(drawn.skills[0], NARUTO.skills[0], 'skills without new art are the same objects');
    const { facePicture, baseFacePicture, skin, skills, ...rest } = drawn;
    const { facePicture: f0, skills: s0, ...original } = NARUTO;
    assert.deepEqual(rest, original);
    assert.deepEqual(skills.map(({ skillimage, baseSkillimage, ...other }) => other), s0.map(({ skillimage, ...other }) => other));
});

test('a match snapshots the skins each player wears on the characters they field', async () => {
    const roster = [NARUTO, SASUKE];
    server.__setTestCharacters(roster);
    server.__setTestAppStateCollection(memoryAppState([MOVIE, SASUKE_SKIN]));
    const users = [
        { username: 'Shino', profile: { equippedSkins: { 'uzumaki-naruto': 'skin_movie', 'uchiha-sasuke': 'skin_sasuke' }, inventory: { skins: ['skin_movie'] } } },
        { username: 'Kiba', profile: { equippedSkins: { 'uchiha-sasuke': 'skin_sasuke' }, inventory: { skins: ['skin_sasuke'] } } },
    ];
    server.__setTestUsersCollection({
        find: (query) => ({ toArray: async () => users.filter((user) => query.username.$in.includes(user.username)) }),
    });
    const match = { players: [
        { username: 'Shino', team: [0, 1] },
        { username: 'Kiba', team: [1] },
        { username: '__game_bot__:x', isBot: true, team: [0] },
    ] };
    await server.attachEquippedSkins(match);
    // Shino wears the Naruto skin; the Sasuke skin is equipped but not owned, so it is ignored.
    assert.deepEqual(Object.keys(match.players[0].skins), ['uzumaki-naruto']);
    assert.equal(match.players[0].skins['uzumaki-naruto'].skillImages['naruto-rasengan'], 'https://i.imgur.com/rasen01.gif');
    assert.deepEqual(Object.keys(match.players[1].skins), ['uchiha-sasuke']);
    assert.equal(match.players[2].skins, undefined, 'bots wear no skins');

    // A failing lookup never blocks the match.
    server.__setTestUsersCollection({ find: () => ({ toArray: async () => { throw new Error('db down'); } }) });
    const quiet = { players: [{ username: 'Shino', team: [0] }] };
    const originalError = console.error;
    console.error = () => {};
    try {
        await server.attachEquippedSkins(quiet);
    } finally {
        console.error = originalError;
    }
    assert.equal(quiet.players[0].skins, undefined);
});

test('the battle roster shows each side its skins; a shared character keeps the viewer\'s own look', () => {
    server.__setTestCharacters([NARUTO, SASUKE]);
    const movie = skinRules.skinView(MOVIE);
    const sasukeSkin = skinRules.skinView(SASUKE_SKIN);
    const match = { players: [
        { username: 'Shino', team: [0], skins: { 'uzumaki-naruto': movie } },
        { username: 'Kiba', team: [1, 0], skins: { 'uchiha-sasuke': sasukeSkin } },
    ] };
    const roster = [NARUTO, SASUKE];
    const shinoView = server.applyMatchSkinsToRoster(roster, match, 'Shino');
    assert.equal(shinoView[0].facePicture, movie.facePicture, 'Shino sees their own skin');
    assert.equal(shinoView[1].facePicture, sasukeSkin.facePicture, 'and the opponent\'s skin on a character only they field');
    const kibaView = server.applyMatchSkinsToRoster(roster, match, 'Kiba');
    assert.equal(kibaView[0].facePicture, 'naruto.png', 'Kiba fields Naruto without a skin, so his roster keeps the original');
    assert.equal(kibaView[1].facePicture, sasukeSkin.facePicture);
    assert.equal(server.applyMatchSkinsToRoster(roster, { players: [{ username: 'Shino', team: [0] }] }, 'Shino'), roster);
});

test('GIF transparency is detected for animated borders', () => {
    const gif = (flags) => Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(7), Buffer.from([0x21, 0xf9, 0x04, flags, 0, 0, 0, 0]), Buffer.from([0x3b])]);
    assert.equal(server.getImageAlphaFromBuffer(gif(0x01)), true);
    assert.equal(server.getImageAlphaFromBuffer(gif(0x00)), false);
});
