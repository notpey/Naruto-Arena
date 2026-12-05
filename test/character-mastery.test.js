const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const {
    DEFAULT_MASTERY_CONFIG,
    validateMasteryConfig,
    resolveMasteryLevel,
    describeMastery,
    crossedMilestones,
    hasReachedMastery,
    resolveMatchMasteryAwards,
    createMasteryService,
} = require('../services/characterMastery');
const createMasteryRouter = require('../routes/mastery');

// ---------- an in-memory stand-in for the MongoDB calls mastery makes ----------

const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
const getPath = (doc, path) => path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), doc);
const setPath = (doc, path, value) => {
    const keys = path.split('.');
    const last = keys.pop();
    keys.reduce((node, key) => (node[key] = node[key] || {}), doc)[last] = value;
};
const matchesCondition = (value, condition) => {
    if (condition && typeof condition === 'object' && !Array.isArray(condition)) {
        return Object.entries(condition).every(([op, operand]) => {
            if (op === '$ne') return Array.isArray(value) ? !value.includes(operand) : value !== operand;
            if (op === '$gte') return Number(value) >= operand;
            if (op === '$in') return operand.includes(value);
            if (op === '$regex') return typeof value === 'string' && new RegExp(operand).test(value);
            throw new Error(`fake collection: unsupported ${op}`);
        });
    }
    return Array.isArray(value) ? value.includes(condition) : value === condition;
};
const matches = (doc, filter = {}) => Object.entries(filter).every(([path, condition]) => matchesCondition(getPath(doc, path), condition));
const tick = () => new Promise((resolve) => setImmediate(resolve));

const fakeCollection = () => {
    const docs = [];
    const uniqueKeys = [];
    const duplicate = () => Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    const violates = (candidate, except) => uniqueKeys.some((keys) => docs.some((doc) => doc !== except
        && keys.every((key) => getPath(doc, key) === getPath(candidate, key))));
    const applyUpdate = (doc, update, inserting) => {
        Object.entries(update.$set || {}).forEach(([path, value]) => setPath(doc, path, clone(value)));
        if (inserting) Object.entries(update.$setOnInsert || {}).forEach(([path, value]) => setPath(doc, path, clone(value)));
        Object.entries(update.$inc || {}).forEach(([path, value]) => setPath(doc, path, (Number(getPath(doc, path)) || 0) + value));
        Object.entries(update.$push || {}).forEach(([path, spec]) => {
            const list = Array.isArray(getPath(doc, path)) ? getPath(doc, path) : [];
            const added = spec && spec.$each ? spec.$each : [spec];
            let next = [...list, ...clone(added)];
            if (spec && spec.$slice !== undefined) next = spec.$slice < 0 ? next.slice(spec.$slice) : next.slice(0, spec.$slice);
            setPath(doc, path, next);
        });
    };
    const seed = (filter) => Object.fromEntries(Object.entries(filter)
        .filter(([, condition]) => !(condition && typeof condition === 'object')));
    const cursor = (rows) => {
        let results = rows;
        const api = {
            sort: (spec) => {
                const [[key, dir]] = Object.entries(spec);
                results = [...results].sort((a, b) => (getPath(a, key) > getPath(b, key) ? dir : -dir));
                return api;
            },
            limit: (count) => { results = results.slice(0, count); return api; },
            toArray: async () => clone(results),
        };
        return api;
    };
    return {
        docs,
        createIndex: async (keys, options = {}) => { if (options.unique) uniqueKeys.push(Object.keys(keys)); },
        find: (filter) => cursor(docs.filter((doc) => matches(doc, filter))),
        findOne: async (filter) => { await tick(); return clone(docs.find((doc) => matches(doc, filter)) || null); },
        insertOne: async (doc) => {
            await tick();
            if (violates(doc)) throw duplicate();
            docs.push(clone(doc));
            return { insertedId: docs.length };
        },
        updateOne: async (filter, update, options = {}) => {
            await tick();
            let doc = docs.find((entry) => matches(entry, filter));
            if (!doc && options.upsert) { doc = seed(filter); applyUpdate(doc, update, true); docs.push(doc); return { matchedCount: 0, upsertedCount: 1 }; }
            if (!doc) return { matchedCount: 0, modifiedCount: 0 };
            applyUpdate(doc, update, false);
            return { matchedCount: 1, modifiedCount: 1 };
        },
        // Each call is atomic, like MongoDB's: the read and write happen with no await between them.
        findOneAndUpdate: async (filter, update, options = {}) => {
            await tick();
            const doc = docs.find((entry) => matches(entry, filter));
            if (doc) {
                const before = clone(doc);
                applyUpdate(doc, update, false);
                return options.returnDocument === 'after' ? clone(doc) : before;
            }
            if (!options.upsert) return null;
            const created = seed(filter);
            applyUpdate(created, update, true);
            if (violates(created)) throw duplicate();
            docs.push(created);
            return options.returnDocument === 'after' ? clone(created) : null;
        },
    };
};

const roster = [
    { characterId: 'uzumaki-naruto', name: 'Uzumaki Naruto', facePicture: 'naruto.png' },
    { characterId: 'uchiha-sasuke', name: 'Uchiha Sasuke', facePicture: 'sasuke.png' },
    { characterId: 'haruno-sakura', name: 'Haruno Sakura', facePicture: 'sakura.png' },
    { characterId: 'kyuubi-naruto', name: 'Kyuubi Naruto', facePicture: 'kyuubi.png' },
    { characterId: 'gaara', name: 'Gaara', facePicture: 'gaara.png' },
    { characterId: 'kankuro', name: 'Kankuro', facePicture: 'kankuro.png' },
];
const USER_IDS = { hero: 'id-hero', rival: 'id-rival' };

const harness = async () => {
    const records = fakeCollection();
    const awards = fakeCollection();
    const log = fakeCollection();
    const appState = fakeCollection();
    const service = createMasteryService({
        getMasteryCollection: () => records,
        getAwardsCollection: () => awards,
        getLogCollection: () => log,
        getAppState: () => appState,
        cacheMs: 0,
    });
    await service.ensureIndexes();
    const xpOf = (userId, characterId) => records.docs.find((doc) => doc.userId === userId && doc.characterId === characterId)?.xp || 0;
    const award = (match, winnerUsername) => service.awardMatch({
        match, winnerUsername, roster,
        resolveUserIds: async (usernames) => Object.fromEntries(usernames.filter((name) => USER_IDS[name]).map((name) => [name, USER_IDS[name]])),
    });
    return { records, awards, log, appState, service, xpOf, award };
};

let matchCounter = 0;
const makeMatch = (overrides = {}) => ({
    matchId: `match-${++matchCounter}`,
    mode: 'ladder',
    status: 'ended',
    players: [
        { username: 'hero', team: [0, 1, 2] },
        { username: 'rival', team: [3, 4, 5] },
    ],
    ...overrides,
});

// ---------- level math ----------

test('mastery levels use cumulative thresholds and change exactly at each one', () => {
    const levels = DEFAULT_MASTERY_CONFIG.levels;
    assert.equal(resolveMasteryLevel(0, levels), 0);
    assert.equal(resolveMasteryLevel(499, levels), 0);
    assert.equal(resolveMasteryLevel(500, levels), 1);
    assert.equal(resolveMasteryLevel(1499, levels), 1);
    assert.equal(resolveMasteryLevel(1500, levels), 2);
    assert.equal(resolveMasteryLevel(3500, levels), 3);
    assert.equal(resolveMasteryLevel(6500, levels), 4);
    assert.equal(resolveMasteryLevel(9999, levels), 4);
    assert.equal(resolveMasteryLevel(10000, levels), 5);

    const mid = describeMastery(2450, levels);
    assert.equal(mid.label, 'Mastery II — Proficiency');
    assert.equal(mid.next.xp, 3500);
    assert.equal(mid.xpToNext, 1050);
    assert.equal(mid.next.numeral, 'III');
    assert.equal(describeMastery(2000, levels).xpToNext, 1500, 'the example in the brief: 2,000 XP is Mastery II, 1,500 from III');
});

test('XP keeps counting past Mastery V, which reads as the maximum level', () => {
    const top = describeMastery(14250);
    assert.equal(top.level, 5);
    assert.equal(top.maxed, true);
    assert.equal(top.xp, 14250);
    assert.equal(top.next, null);
    assert.equal(top.progress, 1);
});

test('crossing several milestones at once lists each one, lowest first', () => {
    assert.deepEqual(crossedMilestones(400, 3600).map((entry) => entry.numeral), ['I', 'II', 'III']);
    assert.deepEqual(crossedMilestones(500, 600), []);
    assert.deepEqual(crossedMilestones(9999, 10000).map((entry) => entry.name), ['Perfection']);
    assert.equal(hasReachedMastery(3500, 3), true);
    assert.equal(hasReachedMastery(3499, 3), false);
});

test('settings are checked: no negative awards, thresholds must climb, six named levels', () => {
    assert.throws(() => validateMasteryConfig({ winXp: -1 }), /from 0/);
    assert.throws(() => validateMasteryConfig({ lossXp: 2.5 }), /whole number/);
    assert.throws(() => validateMasteryConfig({ eligibleModes: ['ranked-ish'] }), /not a battle type/);
    const levels = clone(DEFAULT_MASTERY_CONFIG.levels);
    levels[3].xp = 1500;
    assert.throws(() => validateMasteryConfig({ levels }), /Mastery III must need more XP than Mastery II/);
    assert.throws(() => validateMasteryConfig({ levels: levels.slice(0, 5) }), /exactly 6 levels/);
    const unnamed = clone(DEFAULT_MASTERY_CONFIG.levels);
    unnamed[2].name = '  ';
    assert.throws(() => validateMasteryConfig({ levels: unnamed }), /Give Mastery II a name/);
    const ok = validateMasteryConfig({ winXp: '200', eligibleModes: ['quick', 'ladder', 'private'] });
    assert.equal(ok.winXp, 200);
    assert.deepEqual(ok.eligibleModes, ['ladder', 'quick', 'private']);
    assert.equal(ok.lossXp, 100, 'fields left out keep their value');
});

// ---------- eligibility ----------

test('who earns XP: ladder and quick by default; never private, practice, Tower, bots or a player who left', () => {
    const plan = (overrides, winner = 'hero') => resolveMatchMasteryAwards({ match: makeMatch(overrides), winnerUsername: winner, roster });
    assert.equal(plan({ mode: 'ladder' }).hero.amount, 150);
    assert.equal(plan({ mode: 'quick' }).rival.amount, 100);
    for (const mode of ['private', 'training', 'tower', 'war']) {
        assert.equal(plan({ mode }).hero.eligible, false, `${mode} pays nothing by default`);
        assert.equal(plan({ mode }).hero.reason, 'mode');
    }
    const surrendered = plan({ surrenderedBy: 'rival' });
    assert.equal(surrendered.rival.eligible, false);
    assert.equal(surrendered.rival.reason, 'abandoned');
    assert.equal(surrendered.hero.amount, 150, 'the player who stayed is not penalised');
    assert.equal(plan({ endReason: 'cancelled' }).hero.reason, 'invalidated');
    const vsBot = plan({ players: [{ username: 'hero', team: [0, 1, 2] }, { username: '__game_bot__:m', isBot: true, team: [3, 4, 5] }] });
    assert.deepEqual(Object.keys(vsBot), ['hero'], 'bots never earn mastery');
    assert.equal(plan({}, null).hero.outcome, 'draw');
    assert.equal(plan({}, null).hero.amount, 100, 'a draw pays like a loss');
});

test('characters come from the server roster, never from anything a client could attach to the match', () => {
    const match = makeMatch({
        players: [
            { username: 'hero', team: [0, 1, 2], characterIds: ['gaara'], masteryXp: 99999 },
            { username: 'rival', team: [3, 4, 5] },
        ],
    });
    const plan = resolveMatchMasteryAwards({ match, winnerUsername: 'hero', roster });
    assert.deepEqual(plan.hero.characterIds, ['uzumaki-naruto', 'uchiha-sasuke', 'haruno-sakura']);
    assert.equal(plan.hero.amount, 150);
});

// ---------- awarding ----------

test('a win pays 150 and a loss 100 to each of the three characters, alive or not', async () => {
    const { award, xpOf } = await harness();
    const match = makeMatch({
        board: { hero: [{ hp: 0, alive: false }, { hp: 0, alive: false }, { hp: 5 }], rival: [{ hp: 0 }, { hp: 0 }, { hp: 0 }] },
    });
    const results = await award(match, 'hero');
    for (const id of ['uzumaki-naruto', 'uchiha-sasuke', 'haruno-sakura']) assert.equal(xpOf('id-hero', id), 150);
    for (const id of ['kyuubi-naruto', 'gaara', 'kankuro']) assert.equal(xpOf('id-rival', id), 100);
    assert.equal(results.hero.outcome, 'victory');
    assert.equal(results.hero.characters.length, 3);
    assert.equal(results.hero.characters[0].gained, 150);
    assert.equal(results.hero.characters[0].name, 'Uzumaki Naruto');
    assert.equal(results.hero.characters[0].facePicture, 'naruto.png');
    assert.equal(results.rival.outcome, 'defeat');
});

test('Uzumaki Naruto and Kyuubi Naruto keep separate mastery', async () => {
    const { award, xpOf } = await harness();
    await award(makeMatch({ players: [{ username: 'hero', team: [0, 4, 5] }, { username: 'rival', team: [3, 1, 2] }] }), 'hero');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 150);
    assert.equal(xpOf('id-hero', 'kyuubi-naruto'), 0);
    assert.equal(xpOf('id-rival', 'kyuubi-naruto'), 100);
    assert.equal(xpOf('id-rival', 'uzumaki-naruto'), 0);
});

test('the same match never pays twice: repeats, reconnects and simultaneous end events', async () => {
    const { award, xpOf, awards } = await harness();
    const match = makeMatch();
    const first = await award(match, 'hero');
    const again = await award(match, 'hero');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 150);
    assert.deepEqual(again.hero, first.hero, 'a repeat returns what the first call recorded');

    const racing = makeMatch();
    await Promise.all([award(racing, 'hero'), award(racing, 'hero'), award(racing, 'hero')]);
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 300);
    assert.equal(awards.docs.filter((doc) => doc.matchId === racing.matchId && doc.userId === 'id-hero').length, 1);
});

test('two different matches ending at the same moment both pay in full', async () => {
    const { award, xpOf } = await harness();
    await Promise.all([award(makeMatch(), 'hero'), award(makeMatch(), 'rival'), award(makeMatch(), 'hero')]);
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 150 + 100 + 150);
    assert.equal(xpOf('id-rival', 'gaara'), 100 + 150 + 100);
});

test('a player who surrenders earns nothing; private and practice matches write nothing', async () => {
    const { award, xpOf, records } = await harness();
    await award(makeMatch({ surrenderedBy: 'hero' }), 'rival');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 0);
    assert.equal(xpOf('id-rival', 'gaara'), 150);
    const before = records.docs.length;
    assert.equal(await award(makeMatch({ mode: 'private' }), 'hero'), null);
    assert.equal(await award(makeMatch({ mode: 'training' }), 'hero'), null);
    assert.equal(records.docs.length, before);
});

test('a level-up in one award is reported, including several levels at once', async () => {
    const { award, service, records } = await harness();
    records.docs.push({ userId: 'id-hero', characterId: 'haruno-sakura', xp: 3400, recentMatchIds: [] });
    const result = await award(makeMatch(), 'hero');
    const sakura = result.hero.characters.find((entry) => entry.characterId === 'haruno-sakura');
    assert.equal(sakura.previous.level, 2);
    assert.equal(sakura.current.level, 3);
    assert.deepEqual(sakura.levelsReached.map((entry) => entry.label), ['Mastery III — Expertise']);

    await service.saveConfig({ winXp: 4000 }, 'Admin');
    const big = await award(makeMatch(), 'hero');
    const naruto = big.hero.characters.find((entry) => entry.characterId === 'uzumaki-naruto');
    assert.deepEqual(naruto.levelsReached.map((entry) => entry.numeral), ['I', 'II', 'III']);
});

test('XP keeps building past Mastery V', async () => {
    const { award, records, xpOf } = await harness();
    records.docs.push({ userId: 'id-hero', characterId: 'uzumaki-naruto', xp: 9950, recentMatchIds: [] });
    const first = await award(makeMatch(), 'hero');
    assert.deepEqual(first.hero.characters[0].levelsReached.map((entry) => entry.numeral), ['V']);
    await award(makeMatch(), 'hero');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 10250);
});

test('ACP changes: award amounts apply to later matches, thresholds re-level existing XP, nothing is erased', async () => {
    const { award, service, xpOf } = await harness();
    await award(makeMatch(), 'hero');
    await service.saveConfig({ winXp: 200, lossXp: 50 }, 'Admin');
    await award(makeMatch(), 'hero');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 350);
    assert.equal(xpOf('id-rival', 'gaara'), 150);

    const levels = clone(DEFAULT_MASTERY_CONFIG.levels);
    levels[1].xp = 300;
    levels[1].name = 'Recognised';
    await service.saveConfig({ levels }, 'Admin');
    const mine = await service.getCharacterMastery('id-hero', 'uzumaki-naruto');
    assert.equal(mine.xp, 350, 'XP is untouched');
    assert.equal(mine.level, 1);
    assert.equal(mine.name, 'Recognised');

    await service.saveConfig({ enabled: false }, 'Admin');
    assert.equal(await award(makeMatch(), 'hero'), null, 'switched off: no awards');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 350, 'switching off erases nothing');

    await service.saveConfig({ enabled: true, eligibleModes: ['ladder', 'quick', 'private'] }, 'Admin');
    await award(makeMatch({ mode: 'private' }), 'hero');
    assert.equal(xpOf('id-hero', 'uzumaki-naruto'), 550, 'private battles pay once an admin turns them on');
});

test('a newly released character earns mastery with no setup', async () => {
    const { service, xpOf } = await harness();
    const withNewcomer = [...roster, { characterId: 'nidaime-hokage', name: 'Nidaime Hokage' }];
    await service.awardMatch({
        match: makeMatch({ players: [{ username: 'hero', team: [6, 0, 1] }, { username: 'rival', team: [3, 4, 5] }] }),
        winnerUsername: 'hero',
        roster: withNewcomer,
        resolveUserIds: async () => USER_IDS,
    });
    assert.equal(xpOf('id-hero', 'nidaime-hokage'), 150);
});

test('mastery lives in its own records keyed by account id, so profile and ladder resets cannot touch it', async () => {
    const { award, records } = await harness();
    await award(makeMatch(), 'hero');
    const record = records.docs.find((doc) => doc.characterId === 'uzumaki-naruto' && doc.userId === 'id-hero');
    assert.equal(record.xp, 150);
    assert.ok(record.createdAt && record.updatedAt, 'records carry created and updated times');
    assert.ok(!('username' in record), 'keyed by account id, so a rename keeps mastery');
});

test('admin adjustments need a reason, are logged, and cannot take XP below zero', async () => {
    const { service, log, xpOf } = await harness();
    await assert.rejects(service.adjust({ userId: 'id-hero', characterId: 'gaara', action: 'add', amount: 100, reason: '' }), /reason/);
    const added = await service.adjust({ userId: 'id-hero', username: 'hero', characterId: 'gaara', action: 'add', amount: 700, reason: 'Lost to a bug', by: 'Admin' });
    assert.deepEqual([added.before, added.after], [0, 700]);
    await assert.rejects(service.adjust({ userId: 'id-hero', characterId: 'gaara', action: 'add', amount: -800, reason: 'Too much' }), /only has 700/);
    await service.adjust({ userId: 'id-hero', characterId: 'gaara', action: 'set', amount: 2000, reason: 'Restore', by: 'Admin' });
    const reset = await service.adjust({ userId: 'id-hero', characterId: 'gaara', action: 'reset', reason: 'Exploit', by: 'Admin' });
    assert.deepEqual([reset.before, reset.after, reset.change], [2000, 0, -2000]);
    assert.equal(xpOf('id-hero', 'gaara'), 0);
    assert.equal(log.docs.length, 3);
    assert.equal(log.docs[2].reason, 'Exploit');
    assert.equal(log.docs[2].by, 'Admin');
});

// ---------- HTTP ----------

async function withApp(router, run) {
    const app = express();
    app.use(express.json());
    app.use(router);
    const instance = await new Promise((resolve) => { const server = app.listen(0, () => resolve(server)); });
    try {
        await run(`http://127.0.0.1:${instance.address().port}`);
    } finally {
        await new Promise((resolve) => instance.close(resolve));
    }
}

const routerHarness = async () => {
    const h = await harness();
    const users = fakeCollection();
    users.docs.push({ _id: 'id-hero', username: 'hero', usernameLower: 'hero' }, { _id: 'id-rival', username: 'Rival', usernameLower: 'rival' });
    const router = createMasteryRouter({
        masteryService: h.service,
        requireSession: (req, res, next) => {
            const role = req.get('x-role');
            if (!role) return res.status(401).json({ error: 'Unauthorized.' });
            req.authUser = { username: req.get('x-user') || 'hero', role };
            return next();
        },
        getUsersCollection: () => users,
        getRoster: () => roster,
        getHiddenCharacterIds: async () => new Set(['kankuro']),
    });
    return { ...h, router };
};
const send = (method, body, role = 'admin', user = 'Admin') => ({
    method, headers: { 'content-type': 'application/json', ...(role ? { 'x-role': role } : {}), 'x-user': user }, body: body ? JSON.stringify(body) : undefined,
});

test('players read their mastery overview; it hides staff-only characters and never pays XP', async () => {
    const { router, award, records } = await routerHarness();
    await award(makeMatch({ players: [{ username: 'hero', team: [0, 4, 5] }, { username: 'rival', team: [3, 1, 2] }] }), 'hero');
    records.docs.push({ userId: 'id-hero', characterId: 'haruno-sakura', xp: 12000, recentMatchIds: [] });
    await withApp(router, async (base) => {
        const own = await (await fetch(`${base}/api/mastery`, send('GET', null, 'player', 'hero'))).json();
        assert.equal(own.totals.charactersWithProgress, 3, 'kankuro is staff-only and hidden from the list');
        assert.equal(own.totals.maxed, 1);
        assert.equal(own.totals.xp, 150 + 150 + 12000);
        assert.ok(own.characters.every((entry) => entry.name && typeof entry.level === 'number'));
        const publicView = await fetch(`${base}/api/users/rival/mastery`);
        assert.equal(publicView.status, 200);
        assert.equal((await publicView.json()).totals.xp, 300);
        assert.equal((await fetch(`${base}/api/mastery`, send('GET', null, null))).status, 401);
    });
});

test('only admins can change mastery settings or a player\'s XP', async () => {
    const { router, xpOf } = await routerHarness();
    await withApp(router, async (base) => {
        assert.equal((await fetch(`${base}/api/admin/mastery/config`, send('PUT', { winXp: 9999 }, 'player'))).status, 403);
        assert.equal((await fetch(`${base}/api/admin/mastery/config`, send('PUT', { winXp: 9999 }, 'moderator'))).status, 403);
        const adjust = `${base}/api/admin/mastery/players/hero/characters/gaara`;
        assert.equal((await fetch(adjust, send('POST', { action: 'add', amount: 500, reason: 'nope' }, 'player', 'hero'))).status, 403);
        assert.equal(xpOf('id-hero', 'gaara'), 0);

        const bad = await fetch(`${base}/api/admin/mastery/config`, send('PUT', { config: { lossXp: -5 } }));
        assert.equal(bad.status, 400);
        const saved = await fetch(`${base}/api/admin/mastery/config`, send('PUT', { config: { lossXp: 80 } }));
        assert.equal((await saved.json()).config.lossXp, 80);

        const search = await (await fetch(`${base}/api/admin/mastery/players?search=ri`, send('GET'))).json();
        assert.deepEqual(search.players, ['Rival']);
        const changed = await fetch(adjust, send('POST', { action: 'add', amount: 500, reason: 'Event prize' }));
        assert.equal(changed.status, 200);
        assert.match((await changed.json()).message, /500 Mastery XP \(Mastery I — Recognition\)/);
        const detail = await (await fetch(`${base}/api/admin/mastery/players/hero`, send('GET'))).json();
        assert.equal(detail.log[0].reason, 'Event prize');
        assert.equal(detail.characters.find((entry) => entry.characterId === 'gaara').xp, 500);
        const unknown = await fetch(`${base}/api/admin/mastery/players/hero/characters/not-a-character`, send('POST', { action: 'add', amount: 5, reason: 'test' }));
        assert.equal(unknown.status, 404);
    });
});

// ---------- the server's match-end path ----------

test('match end pays mastery alongside the existing rewards, which are unchanged', async () => {
    const server = require('../server.js');
    const { records, awards, log } = await harness();
    const runQuick = async (withMastery) => {
        const users = [
            { _id: 'id-hero', username: 'hero', createdAt: new Date('2026-01-01'), profile: { ryo: 100, ladder: { level: 10 } } },
            { _id: 'id-rival', username: 'rival', createdAt: new Date('2026-01-01'), profile: { ryo: 100, ladder: { level: 10 } } },
        ];
        server.__setTestUsersCollection({
            find: (filter) => ({ toArray: async () => users.filter((user) => filter.username.$in.includes(user.username)) }),
            updateOne: async (filter, update) => {
                const user = users.find((entry) => entry._id === filter._id);
                if (user && update?.$set?.profile) user.profile = update.$set.profile;
                return { matchedCount: 1 };
            },
        });
        server.__setTestMasteryCollections(withMastery ? { records, awards, log } : {});
        const match = makeMatch({ mode: 'quick' });
        const results = await server.applyMatchCompletionRewards(match, 'hero', new Date());
        return { match, results, users };
    };
    try {
        const without = await runQuick(false);
        const withMastery = await runQuick(true);
        assert.equal(without.match.masteryResults, null, 'no mastery storage: the match still ends normally');
        assert.deepEqual(withMastery.results.hero.ryoParts, without.results.hero.ryoParts, 'Ryo is unchanged');
        assert.equal(withMastery.users[0].profile.ryo, without.users[0].profile.ryo);

        const roster = server.__getCharacters();
        const heroResult = withMastery.match.masteryResults.hero;
        assert.deepEqual(heroResult.characters.map((entry) => entry.characterId), [0, 1, 2].map((index) => roster[index].characterId));
        assert.ok(heroResult.characters.every((entry) => entry.gained === 150));
        assert.ok(withMastery.match.masteryResults.rival.characters.every((entry) => entry.gained === 100));

        const payload = server.buildMatchPayloadForUser({ ...withMastery.match, status: 'ended', board: {} }, 'hero');
        assert.equal(payload.masteryResult.outcome, 'victory');
        assert.equal(server.buildMatchPayloadForUser({ ...withMastery.match, board: {} }, 'rival').masteryResult.outcome, 'defeat');
    } finally {
        server.__setTestUsersCollection(undefined);
        server.__setTestMasteryCollections({});
    }
});
