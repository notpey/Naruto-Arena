// Balance patch: admins collect live characters' changes and publish them together, in one
// roster update, or not at all.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const createAdminRouter = require('../routes/admin.js');
const { buildPatchedRoster } = require('../services/balancePatch');
const { validateCharacterPayload } = require('../services/characterValidation');
const live = require('../data/characters');

const byId = (id) => structuredClone(live.find((character) => character.characterId === id));

// A tiny in-memory app_state collection with what the patch routes use.
function memoryCollection() {
    const docs = [];
    const matches = (doc, query) => Object.entries(query).every(([key, value]) => doc[key] === value);
    const setPath = (doc, dotted, value) => {
        const keys = dotted.split('.');
        let at = doc;
        keys.slice(0, -1).forEach((key) => { at[key] = at[key] && typeof at[key] === 'object' ? at[key] : {}; at = at[key]; });
        if (value === undefined) delete at[keys.at(-1)]; else at[keys.at(-1)] = structuredClone(value);
    };
    return {
        docs,
        findOne: async (query) => structuredClone(docs.find((doc) => matches(doc, query)) || null),
        updateOne: async (query, update, options = {}) => {
            let doc = docs.find((entry) => matches(entry, query));
            if (!doc) {
                if (!options.upsert) return;
                doc = { ...query };
                docs.push(doc);
            }
            Object.entries(update.$set || {}).forEach(([key, value]) => setPath(doc, key, value));
            Object.keys(update.$unset || {}).forEach((key) => setPath(doc, key, undefined));
        },
        deleteOne: async (query) => {
            const index = docs.findIndex((doc) => matches(doc, query));
            if (index !== -1) docs.splice(index, 1);
        },
    };
}
const handler = (router, routePath, method) => router.stack
    .find((entry) => entry.route && entry.route.path === routePath && entry.route.methods[method]).route.stack.at(-1).handle;
const call = async (fn, req) => {
    const result = {};
    const res = { status(code) { result.status = code; return res; }, json(data) { result.body = data; return res; } };
    await fn({ authUser: { username: 'boss', role: 'admin' }, headers: {}, params: {}, body: {}, ...req }, res);
    return result;
};

function setup() {
    let roster = live.map((character) => structuredClone(character));
    const saves = [];
    const router = createAdminRouter({
        requireSession: (req, res, next) => next(),
        appStateCollection: memoryCollection(),
        getCharactersData: () => roster,
        updateCharacters: async (buildNext, options) => {
            const next = await buildNext(roster);
            roster = next;
            saves.push(options);
            return next;
        },
    });
    const route = (routePath, method) => (req) => call(handler(router, routePath, method), req);
    return { router, saves, roster: () => roster, route };
}

test('patched characters go live together, in one roster update', async () => {
    const { saves, roster, route } = setup();
    const tenten = byId('tenten');
    tenten.skills[0].cooldown = 3;
    const baki = byId('baki');
    baki.skills[0].cooldown = 4;

    const put = route('/balance-patch/:characterId', 'put');
    assert.equal((await put({ params: { characterId: 'tenten' }, body: { character: tenten } })).body.ok, true);
    const added = await put({ params: { characterId: 'baki' }, body: { character: baki } });
    assert.deepEqual(added.body.entries.map((entry) => entry.characterId), ['tenten', 'baki']);
    assert.equal(roster().find((c) => c.characterId === 'tenten').skills[0].cooldown, live.find((c) => c.characterId === 'tenten').skills[0].cooldown,
        'nothing changes in the game before publishing');

    const published = await route('/balance-patch/publish', 'post')({});
    assert.equal(published.body.ok, true, published.body.error);
    assert.deepEqual(published.body.published, ['tenten', 'baki']);
    assert.equal(saves.length, 1, 'one roster update');
    assert.deepEqual(saves[0], { savedBy: 'boss', action: 'patch' });
    assert.equal(roster().find((c) => c.characterId === 'tenten').skills[0].cooldown, 3);
    assert.equal(roster().find((c) => c.characterId === 'baki').skills[0].cooldown, 4);
    assert.deepEqual((await route('/balance-patch', 'get')({})).body.entries, [], 'the patch empties');
});

test('a character saved live after joining the patch blocks publishing until it is reviewed', async () => {
    const { saves, roster, route } = setup();
    const put = route('/balance-patch/:characterId', 'put');
    const tenten = byId('tenten');
    tenten.skills[0].cooldown = 3;
    await put({ params: { characterId: 'tenten' }, body: { character: tenten } });
    // Someone saves Tenten live directly.
    roster().find((c) => c.characterId === 'tenten').name = 'Tenten (live edit)';
    const listed = await route('/balance-patch', 'get')({});
    assert.equal(listed.body.entries[0].stale, true);

    const refused = await route('/balance-patch/publish', 'post')({});
    assert.equal(refused.status, 409);
    assert.match(refused.body.error, /saved live after being added to the patch/);
    assert.equal(saves.length, 0, 'nothing went live');

    // Pressing Update patch on the current live version keeps the patch version.
    await put({ params: { characterId: 'tenten' }, body: { character: tenten } });
    assert.equal((await route('/balance-patch/publish', 'post')({})).body.ok, true);
    assert.equal(roster().find((c) => c.characterId === 'tenten').name, 'Tenten');
});

test('the patch refuses what it cannot publish, and can be taken apart', async () => {
    const { route } = setup();
    const put = route('/balance-patch/:characterId', 'put');
    assert.equal((await put({ params: { characterId: 'nobody' }, body: { character: { characterId: 'nobody' } } })).status, 404);
    assert.equal((await put({ params: { characterId: 'tenten' }, body: { character: { ...byId('tenten'), characterId: 'other' } } })).status, 400);
    assert.equal((await put({ params: { characterId: 'tenten' }, body: { character: { ...byId('tenten'), skills: 'nope' } } })).status, 400);
    assert.equal((await route('/balance-patch/publish', 'post')({})).status, 409, 'an empty patch');

    await put({ params: { characterId: 'tenten' }, body: { character: byId('tenten') } });
    await put({ params: { characterId: 'baki' }, body: { character: byId('baki') } });
    const removed = await route('/balance-patch/:characterId', 'delete')({ params: { characterId: 'tenten' } });
    assert.deepEqual(removed.body.entries.map((entry) => entry.characterId), ['baki']);
    await route('/balance-patch', 'delete')({});
    assert.deepEqual((await route('/balance-patch', 'get')({})).body.entries, []);
});

test('only admins can use the balance patch', () => {
    const { router } = setup();
    const gate = router.stack.find((entry) => !entry.route && entry.match('/balance-patch') && !entry.match('/unrelated-route')).handle;
    let blocked = null;
    gate({ authUser: { role: 'moderator' } }, { status: () => ({ json: (body) => { blocked = body; } }) }, () => { blocked = 'passed'; });
    assert.equal(blocked.error, 'Admin access required.');
});

test('buildPatchedRoster leaves the roster alone when any entry is a problem', () => {
    const roster = live.map((character) => structuredClone(character));
    const revisionOf = (character) => character.name;
    const result = buildPatchedRoster(roster, [
        { characterId: 'tenten', character: byId('tenten'), baseRevision: 'Tenten' },
        { characterId: 'baki', character: byId('baki'), baseRevision: 'Someone else' },
    ], { revisionOf, validate: validateCharacterPayload });
    assert.equal(result.next, null);
    assert.equal(result.problems.length, 1);
    assert.match(result.problems[0], /Baki was saved live/);
});

test('the editor offers the patch and the history names it', () => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'charactereditor.html'), 'utf8');
    assert.match(html, /id="add-to-patch"/);
    assert.match(html, /id="patch-panel"/);
    const script = fs.readFileSync(path.join(__dirname, '..', 'charactereditor.js'), 'utf8');
    assert.match(script, /patch: 'Balance patch'/);
    assert.match(script, /\/api\/admin\/balance-patch\/publish/);
});
