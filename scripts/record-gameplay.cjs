// Records gameplay clips for social media: a bot that plays through the real web client
// like a new player (signs up, reads the welcome guide, spins the daily wheel, builds a
// team, plays ranked, finishes a mission) while the screen is captured to MP4 files.
//
// It only does what a player can do: it clicks the same buttons, and picks among the
// skills and targets the server reports as legal (the same /skill/targets call the client
// makes when a skill is clicked). Choices are scored with the server bot's own scorer.
//
// Usage:
//   node scripts/record-gameplay.cjs                      local throwaway server + database
//   node scripts/record-gameplay.cjs --base https://...   play on a running site (e.g. live)
// Options:
//   --username NAME --password PASS   use this account; created through the sign-up form if it doesn't exist
//   --team "Uzumaki Naruto,Uchiha Sasuke,Haruno Sakura"
//   --matches 2                       ranked matches to play after the mission scenes
//   --mission a-new-generation        keep playing until this mission completes (none: skip)
//   --max-mission-matches 8           stop trying for the mission after this many matches
//   --scenes signup,ranked,mission,tower   which scenes to record, in order
//   --tower-battles 2                 Tower battles to play in the tower scene
//   --size 1280x800                   video size
//   --headed                          show the browser while recording
//   --out recordings                  output folder (a dated subfolder is created)
'use strict';

const { chromium } = require('@playwright/test');
const { spawn, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { describeSkill, scorePlay, pickRandomChakraType } = require('../services/battleBot');

const root = path.join(__dirname, '..');

// ---------------------------------------------------------------- options

const args = (() => {
    const out = {};
    const argv = process.argv.slice(2);
    for (let i = 0; i < argv.length; i++) {
        const key = argv[i];
        if (!key.startsWith('--')) continue;
        const name = key.slice(2);
        const next = argv[i + 1];
        if (next === undefined || next.startsWith('--')) out[name] = true;
        else { out[name] = next; i++; }
    }
    return out;
})();

const [width, height] = String(args.size || '1280x800').split('x').map(Number);
const opts = {
    base: typeof args.base === 'string' ? args.base.replace(/\/+$/, '') : null,
    username: typeof args.username === 'string' ? args.username : null,
    password: typeof args.password === 'string' ? args.password : null,
    team: String(args.team || 'Uzumaki Naruto,Uchiha Sasuke,Haruno Sakura').split(',').map((s) => s.trim()).filter(Boolean),
    matches: Number.isFinite(Number(args.matches)) ? Number(args.matches) : 2,
    mission: args.mission === 'none' ? null : String(args.mission || 'a-new-generation'),
    maxMissionMatches: Number(args['max-mission-matches']) || 8,
    scenes: String(args.scenes || 'signup,ranked,mission,tower').split(',').map((s) => s.trim()),
    towerBattles: Number.isFinite(Number(args['tower-battles'])) ? Number(args['tower-battles']) : 2,
    width: width || 1280,
    height: height || 800,
    headed: Boolean(args.headed),
    out: path.resolve(root, String(args.out || 'recordings')),
};

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const runDir = path.join(opts.out, stamp);
fs.mkdirSync(runDir, { recursive: true });
const log = (...parts) => {
    const line = `[${new Date().toLocaleTimeString()}] ${parts.join(' ')}`;
    console.log(line);
    fs.appendFileSync(path.join(runDir, 'run.log'), line + '\n');
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rand = (min, max) => min + Math.random() * (max - min);
const think = (min, max) => sleep(rand(min, max));

// ---------------------------------------------------------------- local server

const startLocalServer = async () => {
    const port = 4300 + Math.floor(Math.random() * 400);
    const base = `http://127.0.0.1:${port}`;
    const database = 'naruto_arena_recorder_' + Date.now();
    const server = spawn(process.execPath, ['server.js'], {
        cwd: root, windowsHide: true, env: {
            ...process.env, PORT: String(port), MONGODB_URI: 'mongodb://127.0.0.1:27017', MONGODB_DB: database,
            JWT_SECRET: crypto.randomBytes(48).toString('hex'), ALLOW_INSECURE_HTTP: 'true', NODE_ENV: 'test',
            RESEND_API_KEY: '', RECOVERY_EMAIL_FROM: '', PUBLIC_APP_URL: '', CORS_ORIGIN: base, ENABLE_BATTLE_BOTS: 'true',
        },
    });
    const serverLog = fs.createWriteStream(path.join(runDir, 'server.log'));
    server.stdout.pipe(serverLog); server.stderr.pipe(serverLog);
    for (let i = 0; i < 150; i++) {
        try { if ((await fetch(base + '/api/health')).ok) return { base, server, database }; } catch {}
        await sleep(200);
    }
    server.kill();
    throw new Error('Local server did not start. Is MongoDB running on 127.0.0.1:27017? See server.log.');
};

// ---------------------------------------------------------------- screen capture
// CDP screencast frames are saved with their timestamps, then encoded at a constant 30fps,
// so the clip keeps real-time pacing and full sharpness.

const ffmpegPath = (() => {
    const probe = spawnSync('ffmpeg', ['-version'], { windowsHide: true });
    return probe.status === 0 ? 'ffmpeg' : null;
})();

const startCapture = async (page, name) => {
    const dir = path.join(runDir, '.frames-' + name);
    fs.mkdirSync(dir, { recursive: true });
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    let writing = Promise.resolve();
    cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
        cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
        const file = path.join(dir, String(frames.length).padStart(6, '0') + '.jpg');
        frames.push({ file, t: metadata.timestamp });
        writing = writing.then(() => fs.promises.writeFile(file, Buffer.from(data, 'base64')));
    });
    const begin = () => cdp.send('Page.startScreencast', {
        format: 'jpeg', quality: 92, maxWidth: opts.width, maxHeight: opts.height, everyNthFrame: 2,
    });
    await begin();
    // Navigations restart the renderer's screencast; resume it after each load.
    const onLoad = () => begin().catch(() => {});
    page.on('load', onLoad);
    const startedAt = Date.now() / 1000;
    return {
        name,
        async stop() {
            page.off('load', onLoad);
            const endedAt = Date.now() / 1000;
            await cdp.send('Page.stopScreencast').catch(() => {});
            await writing;
            await cdp.detach().catch(() => {});
            if (!frames.length) { log(`No frames captured for ${name}.`); return null; }
            const list = [];
            frames.forEach((frame, i) => {
                const next = i + 1 < frames.length ? frames[i + 1].t : endedAt;
                const duration = Math.max(0.001, next - frame.t);
                list.push(`file '${frame.file.replace(/\\/g, '/')}'`, `duration ${duration.toFixed(4)}`);
            });
            list.push(`file '${frames[frames.length - 1].file.replace(/\\/g, '/')}'`);
            const listFile = path.join(dir, 'frames.txt');
            fs.writeFileSync(listFile, list.join('\n'));
            const target = path.join(runDir, name + '.mp4');
            if (!ffmpegPath) {
                log(`ffmpeg not found; frames for ${name} kept in ${dir}`);
                return dir;
            }
            const result = spawnSync(ffmpegPath, [
                '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', listFile,
                '-vf', `scale=${opts.width}:${opts.height}:flags=lanczos,format=yuv420p`, '-r', '30', '-fps_mode', 'cfr',
                '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-movflags', '+faststart', target,
            ], { windowsHide: true });
            if (result.status !== 0) {
                log(`ffmpeg failed for ${name}: ${String(result.stderr).slice(0, 500)}`);
                return dir;
            }
            fs.rmSync(dir, { recursive: true, force: true });
            log(`Saved ${path.relative(root, target)} (${Math.round(endedAt - startedAt)}s)`);
            return target;
        },
    };
};

// ---------------------------------------------------------------- human-looking cursor
// Headless screenshots carry no cursor, so the page draws the game's own cursor art
// where the mouse is. Movement follows eased curves with a little overshoot.

const cursorInitScript = () => {
    const install = () => {
        if (document.getElementById('__rec_cursor')) return;
        const img = document.createElement('img');
        img.id = '__rec_cursor';
        img.src = '/cursor.png';
        Object.assign(img.style, {
            position: 'fixed', left: '0px', top: '0px', width: '50px', height: '50px', zIndex: 2147483647,
            pointerEvents: 'none', transform: 'translate(var(--x, -100px), var(--y, -100px))', willChange: 'transform',
        });
        const saved = sessionStorage.getItem('__rec_cursor_pos');
        if (saved) {
            const [x, y] = saved.split(',');
            img.style.setProperty('--x', x + 'px'); img.style.setProperty('--y', y + 'px');
        }
        document.documentElement.appendChild(img);
        window.addEventListener('mousemove', (event) => {
            img.style.setProperty('--x', event.clientX + 'px');
            img.style.setProperty('--y', event.clientY + 'px');
            sessionStorage.setItem('__rec_cursor_pos', event.clientX + ',' + event.clientY);
        }, true);
        window.addEventListener('mousedown', () => { img.src = '/cursor_click.png'; }, true);
        window.addEventListener('mouseup', () => { img.src = '/cursor.png'; }, true);
    };
    if (document.documentElement) install();
    document.addEventListener('DOMContentLoaded', install);
};

const createHand = (page) => {
    let pos = { x: opts.width * 0.55, y: opts.height * 0.6 };
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const moveTo = async (x, y) => {
        const from = { ...pos };
        const dist = Math.hypot(x - from.x, y - from.y);
        if (dist < 2) { await page.mouse.move(x, y); pos = { x, y }; return; }
        const duration = Math.min(900, 180 + dist * 0.9) * rand(0.85, 1.2);
        const steps = Math.max(8, Math.round(duration / 16));
        // A bowed path: one control point pushed sideways from the straight line.
        const bow = rand(-0.18, 0.18) * dist;
        const nx = -(y - from.y) / dist; const ny = (x - from.x) / dist;
        const c = { x: (from.x + x) / 2 + nx * bow, y: (from.y + y) / 2 + ny * bow };
        // Slight overshoot on longer moves, corrected at the end.
        const over = dist > 250 ? rand(4, 10) : 0;
        const tx = x + ((x - from.x) / dist) * over; const ty = y + ((y - from.y) / dist) * over;
        for (let i = 1; i <= steps; i++) {
            const t = ease(i / steps);
            const px = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * c.x + t * t * tx;
            const py = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * c.y + t * t * ty;
            await page.mouse.move(px, py);
            await sleep(duration / steps);
        }
        if (over) { await sleep(rand(40, 90)); await page.mouse.move(x, y, { steps: 4 }); }
        pos = { x, y };
    };
    const pointIn = async (locator) => {
        await locator.scrollIntoViewIfNeeded().catch(() => {});
        const box = await locator.boundingBox();
        if (!box) throw new Error('Element is not visible.');
        return {
            x: box.x + box.width * rand(0.35, 0.65),
            y: box.y + box.height * rand(0.35, 0.65),
        };
    };
    return {
        get pos() { return pos; },
        moveTo,
        async hover(locator, linger = [250, 600]) {
            const p = await pointIn(locator);
            await moveTo(p.x, p.y);
            await think(...linger);
        },
        async click(locator, { pause = [120, 320], double = false } = {}) {
            const p = await pointIn(locator);
            await moveTo(p.x, p.y);
            await think(...pause);
            await page.mouse.down(); await sleep(rand(50, 110)); await page.mouse.up();
            if (double) { await sleep(rand(70, 130)); await page.mouse.down(); await sleep(rand(40, 80)); await page.mouse.up(); }
        },
        async type(locator, text) {
            await this.click(locator);
            for (const ch of text) {
                await page.keyboard.type(ch);
                await sleep(rand(45, 160) + (Math.random() < 0.08 ? rand(150, 400) : 0));
            }
        },
        async wander() {
            // An idle drift, like a hand resting on the mouse.
            await moveTo(pos.x + rand(-60, 60), pos.y + rand(-40, 40));
        },
    };
};

// ---------------------------------------------------------------- browser + scenes

const randomUsername = () => {
    const first = ['Kage', 'Leaf', 'Ramen', 'Sage', 'Kunai', 'Hidden', 'Shadow', 'Storm', 'Ember', 'Mist', 'Sand', 'Fox'];
    const second = ['walker', 'blade', 'lord', 'kid', 'fang', 'runner', 'mode', 'heart', 'shinobi', 'wolf'];
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    return pick(first) + pick(second) + Math.floor(rand(10, 999));
};

const run = async () => {
    let local = null;
    let base = opts.base;
    if (!base) {
        log('Starting a local server on a throwaway database...');
        local = await startLocalServer();
        base = local.base;
    }
    log('Site:', base);
    const account = {
        username: opts.username || randomUsername(),
        password: opts.password || 'Rec-' + crypto.randomBytes(9).toString('base64url'),
    };
    fs.writeFileSync(path.join(runDir, 'account.txt'), `site: ${base}\nusername: ${account.username}\npassword: ${account.password}\n`);
    log('Account:', account.username, '(credentials in account.txt)');

    const browser = await chromium.launch({ headless: !opts.headed });
    const context = await browser.newContext({
        viewport: { width: opts.width, height: opts.height }, deviceScaleFactor: 1,
    });
    await context.addInitScript(cursorInitScript);
    // Retries dropped connections (keep-alive resets, a slow host waking up).
    const api = async (url, init = {}) => {
        for (let attempt = 1; ; attempt++) {
            try {
                return await context.request.fetch(base + url, init);
            } catch (error) {
                if (attempt >= 4) throw error;
                await sleep(800 * attempt);
            }
        }
    };

    const stats = { played: 0, won: 0 };
    const clipNumber = { n: 0 };
    const scene = async (name, body) => {
        clipNumber.n += 1;
        const clipName = String(clipNumber.n).padStart(2, '0') + '-' + name;
        const page = await context.newPage();
        page.on('pageerror', (error) => log('page error:', error.message));
        const capture = await startCapture(page, clipName);
        const hand = createHand(page);
        try {
            await body(page, hand);
            await think(1200, 1800);
        } catch (error) {
            log(`Scene ${clipName} failed: ${error.stack || error.message}`);
            await page.screenshot({ path: path.join(runDir, clipName + '-error.png') }).catch(() => {});
        } finally {
            await capture.stop();
            await page.close().catch(() => {});
        }
    };

    const hasAccount = opts.username
        ? (await api('/api/login', { method: 'POST', data: { username: account.username, password: account.password } })).ok()
        : false;
    await context.clearCookies();

    try {
        for (const name of opts.scenes) {
            if (name === 'signup') {
                if (hasAccount) { log('Account exists; skipping sign-up.'); continue; }
                await scene('signup-and-first-look', async (page, hand) => {
                    await signUp(page, hand, base, account);
                    await firstLook(page, hand, base);
                });
                continue;
            }
            await ensureLoggedIn(context, base, account);
            if (name === 'ranked') {
                if (opts.mission) {
                    for (let i = 0; i < opts.maxMissionMatches; i++) {
                        if (await missionComplete(api, opts.mission)) break;
                        await scene(`ranked-${stats.played + 1}`, (page, hand) => rankedMatch(page, hand, base, api, stats));
                        if (await missionComplete(api, opts.mission)) {
                            log(`*** Mission ${opts.mission} completed in clip ranked-${stats.played} (see its results screen).`);
                        }
                    }
                    if (!(await missionComplete(api, opts.mission))) log(`Mission ${opts.mission} not finished after ${opts.maxMissionMatches} matches.`);
                }
                for (let i = 0; i < opts.matches; i++) {
                    await scene(`ranked-${stats.played + 1}`, (page, hand) => rankedMatch(page, hand, base, api, stats));
                }
            } else if (name === 'tower') {
                await scene('tower', (page, hand) => towerRun(page, hand, base, api, stats, opts.towerBattles));
            } else if (name === 'mission') {
                await scene('missions-tab', (page, hand) => showMissions(page, hand, base, api, opts.mission));
            } else {
                log('Unknown scene:', name);
            }
        }
    } finally {
        log(`Done. Matches played: ${stats.played}, won: ${stats.won}. Clips in ${runDir}`);
        await browser.close();
        if (local) local.server.kill();
    }
};

const ensureLoggedIn = async (context, base, account) => {
    const me = await context.request.get(base + '/api/me');
    if (me.ok()) return;
    const res = await context.request.post(base + '/api/login', { data: { username: account.username, password: account.password } });
    if (!res.ok()) throw new Error('Login failed: ' + (await res.text()));
};

// ---------------------------------------------------------------- scene: sign-up

const signUp = async (page, hand, base, account) => {
    await page.goto(base + '/index.html');
    await page.locator('#auth-toggle').waitFor({ state: 'visible', timeout: 30000 });
    await think(1800, 2600);
    await hand.wander();
    await hand.click(page.locator('#auth-toggle'));
    await think(500, 900);
    const form = page.locator('#auth-form');
    await hand.type(form.locator('input[name="username"]'), account.username);
    await think(200, 500);
    await hand.type(form.locator('input[name="password"]'), account.password);
    await think(200, 400);
    await hand.type(form.locator('input[name="confirmPassword"]'), account.password);
    await think(200, 400);
    await hand.type(form.locator('input[name="email"]'), account.username.toLowerCase() + '@example.com');
    await think(400, 800);
    const registered = page.waitForResponse((r) => r.url().includes('/api/register'), { timeout: 30000 });
    await hand.click(page.locator('#auth-submit'));
    const response = await registered;
    if (!response.ok()) throw new Error('Sign-up failed: ' + (await response.text()));
    log('Signed up as', account.username);
    await think(1800, 2600);
};

// ---------------------------------------------------------------- scene: first look

const dismissStartupModals = async (page, hand, { spin = true } = {}) => {
    const guide = page.locator('.academy-guide-dismiss-btn');
    if (await guide.isVisible({ timeout: 4000 }).catch(() => false)) {
        // Read the guide like a new player would.
        for (const step of await page.locator('.academy-guide-step').all()) await hand.hover(step, [900, 1500]);
        await hand.click(guide);
        await think(900, 1400);
    }
    const spinButton = page.locator('[data-daily-spin-go]');
    await spinButton.waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
    if (await spinButton.isVisible().catch(() => false)) {
        if (spin) {
            await think(600, 1100);
            await hand.click(spinButton);
            await think(6500, 7500);
            const result = await page.locator('[data-daily-spin-side]').innerText().catch(() => '');
            log('Daily spin:', result.replace(/\s+/g, ' ').trim().slice(0, 80));
            await think(1200, 1800);
        }
        await hand.click(page.locator('[data-daily-spin-close]').first());
        await think(700, 1100);
    }
};

// Returns 'ingame' when the game sends the player back into a match that is still running.
const openSelection = async (page, base) => {
    await page.goto(base + '/selection.html');
    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
        if (page.url().includes('/ingame.html')) {
            await page.locator('.player-characters .skillimage').first().waitFor({ timeout: 30000 }).catch(() => {});
            return 'ingame';
        }
        if ((await page.locator('.slot-list .slot-item img').count().catch(() => 0)) >= 3) return 'selection';
        await sleep(300);
    }
    throw new Error('The selection screen did not load.');
};

const firstLook = async (page, hand, base) => {
    await openSelection(page, base);
    await think(1200, 1800);
    await dismissStartupModals(page, hand);
    await buildTeam(page, hand, { browse: true });
};

const buildTeam = async (page, hand, { browse = false } = {}) => {
    const filled = await page.locator('.selected-character-slot img').count().catch(() => 0);
    const names = await page.locator('.selected-character-slot img').evaluateAll((imgs) => imgs.map((i) => i.alt)).catch(() => []);
    if (filled >= 3 && opts.team.every((n) => names.includes(n))) return;
    if (filled > 0) {
        // Clear the saved team by double-clicking each filled slot.
        for (let i = 0; i < 3; i++) {
            const slotImg = page.locator('.selected-character-slot img').first();
            if (!(await slotImg.count())) break;
            await hand.click(page.locator('.selected-character-slot').filter({ has: page.locator('img') }).first(), { double: true });
            await think(300, 500);
        }
    }
    const slotFor = (name) => page.locator(`.slot-list .slot-item:has(img[alt="${name.replace(/"/g, '\\"')}"])`).first();
    if (browse) {
        // Look over a few characters first: click to view their skills.
        const all = await page.locator('.slot-list .slot-item').all();
        const browsePicks = all.slice(0, Math.min(all.length, 9)).sort(() => Math.random() - 0.5).slice(0, 2);
        for (const item of browsePicks) {
            await hand.click(item);
            await think(1000, 1600);
            const skills = await page.locator('.skill-images img.skill-image').all().catch(() => []);
            for (const skill of skills.slice(0, 2)) { await hand.click(skill).catch(() => {}); await think(1200, 2000); }
        }
    }
    const search = page.locator('#roster-search');
    for (const name of opts.team) {
        let item = slotFor(name);
        let searched = false;
        if (!(await item.isVisible().catch(() => false))) {
            // Not on this page of the roster: search for it, like a player would.
            await hand.type(search, name.split(' ').pop());
            await think(700, 1100);
            searched = true;
            item = slotFor(name);
            if (!(await item.isVisible().catch(() => false))) throw new Error(`Character "${name}" is not on the roster.`);
        }
        await hand.click(item);
        await think(browse ? 1300 : 500, browse ? 2200 : 900);
        await hand.click(item, { double: true, pause: [80, 160] });
        await think(500, 900);
        if (searched) { await search.fill(''); await search.dispatchEvent('input'); await think(300, 600); }
    }
    const count = await page.locator('.selected-character-slot img').count().catch(() => 0);
    if (count < 3) throw new Error(`Team has ${count} of 3 characters; check --team names.`);
};

// ---------------------------------------------------------------- scene: ranked match

const rankedMatch = async (page, hand, base, api, stats) => {
    if (await openSelection(page, base) === 'ingame') {
        log('A match was still running; resuming it.');
    } else {
        await think(900, 1400);
        await dismissStartupModals(page, hand);
        await buildTeam(page, hand);
        await think(600, 1200);
        await hand.click(page.locator('.ladder-button'));
        await page.waitForURL('**/ingame.html**', { timeout: 120000 });
    }
    const result = await battleAndContinue(page, hand, api, '**/selection.html**');
    stats.played += 1;
    if (result.won) stats.won += 1;
};

// Plays the battle on screen, lingers on the results, then presses Continue.
const battleAndContinue = async (page, hand, api, exitUrl) => {
    const matchId = new URL(page.url()).searchParams.get('matchId');
    log('Match', matchId);
    const roster = await (await api('/api/characters')).json();
    const result = await playMatch(page, hand, api, matchId, roster.characters || []);
    log(`Match ${matchId} ${result.won ? 'won' : 'lost'} in ${result.turns} turns.`);
    await think(4500, 6000);
    const cont = page.locator('.battle-end-continue');
    if (await cont.isVisible().catch(() => false)) {
        await hand.hover(page.locator('.battle-end-panel'), [800, 1400]);
        await hand.click(cont);
        await page.waitForURL(exitUrl, { timeout: 30000 }).catch(() => {});
        await think(1500, 2200);
    }
    return result;
};

// ---------------------------------------------------------------- scene: tower

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];
const visibleAll = async (page, selector) => {
    const all = await page.locator(selector).all();
    const out = [];
    for (const item of all) if (await item.isVisible().catch(() => false) && await item.isEnabled().catch(() => false)) out.push(item);
    return out;
};

const towerRun = async (page, hand, base, api, stats, battles) => {
    await page.goto(base + '/tower.html');
    await page.locator('.tw-main').waitFor({ timeout: 30000 });
    await think(1800, 2600);
    let fought = 0;
    let stale = 0;
    let lastHtml = '';
    for (let step = 0; step < 80; step++) {
        if (page.url().includes('ingame.html')) {
            const result = await battleAndContinue(page, hand, api, '**/tower.html**');
            stats.played += 1; if (result.won) stats.won += 1;
            fought += 1;
            await page.locator('.tw-main').waitFor({ timeout: 30000 }).catch(() => {});
            await think(1500, 2200);
            if (!result.won) { log('Tower run ended in defeat.'); await think(2500, 3500); return; }
            continue;
        }
        const html = await page.locator('.tw-main').innerHTML().catch(() => '');
        stale = html === lastHtml ? stale + 1 : 0;
        lastHtml = html;
        if (stale > 4) { log('Tower screen stopped changing; ending the scene.'); return; }

        const first = async (selector) => (await visibleAll(page, selector))[0] || null;
        let target;
        if ((target = await visibleAll(page, 'button.tw-member.is-pickable')).length) {
            await hand.click(pickRandom(target));
        } else if ((target = await first('[data-fusion-ok]'))) {
            await think(1500, 2500); await hand.click(target);
        } else if ((target = await first('[data-new]'))) {
            log('Tower run is over.'); await think(3000, 4000); return;
        } else if ((target = await first('[data-start="standard"]'))) {
            await hand.click(target);
        } else if ((await visibleAll(page, '.tw-candidate')).length) {
            for (const slot of [0, 1, 2]) {
                const options = await visibleAll(page, `.tw-candidate[data-slot="${slot}"]`);
                if (!options.length || await page.locator(`.tw-candidate[data-slot="${slot}"][aria-pressed="true"]`).count()) continue;
                for (const option of options) await hand.hover(option, [400, 800]);
                await hand.click(pickRandom(options));
                await think(500, 900);
            }
            const take = await first('[data-take]');
            if (take) { await think(800, 1400); await hand.click(take); }
        } else if ((target = await visibleAll(page, '[data-reward]')).length) {
            for (const button of target) await hand.hover(button, [900, 1600]);
            await hand.click(pickRandom(target));
        } else if ((target = await visibleAll(page, 'button[data-node]')).length) {
            for (const node of target) await hand.hover(node, [500, 900]);
            if (fought >= battles) { log(`Tower: ${fought} battle(s) recorded.`); await think(1500, 2500); return; }
            await hand.click(pickRandom(target));
        } else if ((target = await first('[data-fight]'))) {
            if (fought >= battles) { log(`Tower: ${fought} battle(s) recorded.`); return; }
            await think(1500, 2500);
            await hand.click(target);
            await page.waitForURL('**/ingame.html**', { timeout: 60000 }).catch(() => {});
        } else if ((target = await visibleAll(page, '[data-option]')).length) {
            await hand.hover(page.locator('.tw-main'), [2500, 3500]);
            await hand.click(pickRandom(target));
        } else if ((target = await first('[data-rest]')) || (target = await first('[data-continue]')) || (target = await first('[data-leave]'))) {
            await think(1200, 2000); await hand.click(target);
        } else if ((target = await first('[data-skip]'))) {
            await hand.click(target);
        } else {
            await sleep(1000);
        }
        await think(1200, 2000);
    }
};

const getMatch = async (api, matchId) => {
    const res = await api(`/api/match/${encodeURIComponent(matchId)}`);
    if (!res.ok()) return null;
    return res.json();
};

const playMatch = async (page, hand, api, matchId, roster) => {
    const byName = new Map(roster.map((character) => [character.name, character]));
    let turns = 0;
    const deadline = Date.now() + 30 * 60 * 1000;
    let misses = 0;
    while (Date.now() < deadline) {
        const state = await getMatch(api, matchId).catch(() => null);
        if (!state) {
            if (++misses > 10) throw new Error('Match state unavailable.');
            await sleep(1500);
            continue;
        }
        misses = 0;
        const me = state.player?.username;
        if (state.status === 'ended') {
            await page.locator('.battle-end-overlay[aria-hidden="false"]').waitFor({ timeout: 20000 }).catch(() => {});
            return { won: state.winner === me, turns };
        }
        const ready = page.locator('.ready-section');
        const myTurnOnScreen = state.currentTurn === me && await ready.isVisible().catch(() => false)
            && await page.locator('.player-characters .skillimage').first().isVisible().catch(() => false);
        if (!myTurnOnScreen) {
            // Opponent's turn: idle like a player waiting, sometimes inspecting their team.
            if (Math.random() < 0.25) {
                const enemies = await page.locator('.enemy-characters .character-face').all();
                if (enemies.length) await hand.hover(enemies[Math.floor(Math.random() * enemies.length)], [600, 1200]).catch(() => {});
            } else if (Math.random() < 0.3) {
                await hand.wander();
            }
            await sleep(700);
            continue;
        }
        turns += 1;
        await think(900, 1800);
        await playTurn(page, hand, api, matchId, me, byName);
        await endTurn(page, hand, api, matchId);
        await sleep(1200);
    }
    throw new Error('Match took longer than 30 minutes.');
};

const usableSkills = (page) => page.locator('.player-characters .skillimage[data-actor-slot]').evaluateAll((imgs) => imgs
    .filter((img) => img.style.opacity !== '0.4' && img.offsetParent !== null)
    .map((img) => ({ actorSlot: Number(img.dataset.actorSlot), skillIdx: Number(img.dataset.skillIdx), name: img.alt })));

const characterNameAt = (page, slot) => page
    .locator(`.player-characters .character-card[data-slot="${slot}"] .character-face`).getAttribute('alt');

const findSkillDefinition = (character, name, skillIdx) => {
    const skills = Array.isArray(character?.skills) ? character.skills : [];
    return skills.find((skill) => skill?.name === name) || skills[skillIdx] || null;
};

const playTurn = async (page, hand, api, matchId, me, byName) => {
    const actedSlots = new Set();
    for (let guard = 0; guard < 6; guard++) {
        const state = await getMatch(api, matchId);
        if (!state || state.status === 'ended' || state.currentTurn !== me) return;
        const queuedSlots = Object.keys(state.pendingTurn?.queuedByActorSlot || {}).map(Number);
        queuedSlots.forEach((slot) => actedSlots.add(slot));
        const candidates = (await usableSkills(page)).filter((s) => !actedSlots.has(s.actorSlot));
        if (!candidates.length) return;
        let best = null;
        for (const candidate of candidates) {
            const characterName = await characterNameAt(page, candidate.actorSlot).catch(() => null);
            const skill = findSkillDefinition(byName.get(characterName), candidate.name, candidate.skillIdx);
            const res = await api(`/api/match/${encodeURIComponent(matchId)}/skill/targets`, {
                method: 'POST', data: { actorSlot: candidate.actorSlot, skillIndex: candidate.skillIdx },
            });
            if (!res.ok()) continue;
            const options = await res.json();
            if (!options?.targets?.length) continue;
            // elite: the scorer's sharper mode (focus fire, timely defense, little randomness).
            const play = scorePlay({ match: state, username: me, actorSlot: candidate.actorSlot, skill: skill || {}, options, elite: true });
            if (!play) continue;
            // Skills the scorer can't read (custom mechanics) still get a modest base score.
            const summary = describeSkill(skill || {});
            const unread = !Object.values(summary).some(Boolean);
            const score = play.score + (unread ? 12 : 0);
            if (!best || score > best.score) best = { ...candidate, score, selection: play.selection, mode: options.mode };
        }
        if (!best || best.score < 6) return;
        const skillEl = page.locator(`.player-characters .skillimage[data-actor-slot="${best.actorSlot}"][data-skill-idx="${best.skillIdx}"]`);
        // Read it first: hovering shows the skill card at the bottom of the screen.
        await hand.hover(skillEl, [500, 1300]);
        await hand.click(skillEl, { pause: [60, 150] });
        const target = best.selection[0];
        const targetFace = page.locator(`.character-card[data-username="${target.username}"][data-slot="${target.slot}"] .character-face`);
        await page.locator('.target-overlay').first().waitFor({ timeout: 5000 }).catch(() => {});
        await think(350, 800);
        const classChoice = page.locator('.class-choice-popup.visible .class-choice-popup-options button').first();
        await hand.click(targetFace);
        if (await classChoice.isVisible({ timeout: 800 }).catch(() => false)) {
            await think(400, 800);
            await hand.click(classChoice);
        }
        await page.waitForResponse((r) => r.url().includes('/skill/queue'), { timeout: 6000 }).catch(() => {});
        actedSlots.add(best.actorSlot);
        log(`  ${best.name} -> ${target.username === me ? 'ally' : 'enemy'} slot ${target.slot} (score ${best.score.toFixed(0)})`);
        await think(600, 1300);
    }
};

const endTurn = async (page, hand, api, matchId) => {
    await hand.click(page.locator('.ready-section'));
    const dialog = page.locator('.ChakraChooseEndTurn');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.ChakraChooseEndTurn')).visibility === 'visible', null, { timeout: 5000 }).catch(() => {});
    await think(500, 900);
    // Pay random-chakra costs: add from the type held most, keeping scarce types.
    for (let guard = 0; guard < 12; guard++) {
        const needed = Number(await dialog.locator('.chakrachoose .chakrachoosered').innerText().catch(() => '0')) || 0;
        if (needed <= 0) break;
        const rows = await dialog.locator('.chakra-column .chakra-row').all();
        const pool = {};
        for (const row of rows) {
            const type = (await row.locator('.chakra-name').innerText()).trim().toLowerCase();
            pool[type] = Number(await row.locator('.chakra-amount').innerText()) || 0;
        }
        const type = pickRandomChakraType(pool, Object.keys(pool));
        if (!type) break;
        const row = dialog.locator('.chakra-column .chakra-row').filter({ hasText: type.toUpperCase() });
        const assigned = page.waitForResponse((r) => r.url().includes('/random'), { timeout: 4000 }).catch(() => {});
        await hand.click(row.locator('.plus-button'), { pause: [100, 250] });
        await assigned;
        await think(250, 500);
    }
    await think(400, 800);
    const ended = page.waitForResponse((r) => r.url().includes('/turn/end'), { timeout: 8000 }).catch(() => null);
    await hand.click(dialog.locator('.ok-buttonendturn'));
    if (!(await ended)) log('  End turn did not go through; the turn timer will end it.');
};

// ---------------------------------------------------------------- scene: missions

const missionComplete = async (api, missionId) => {
    if (!missionId) return true;
    const res = await api('/api/missions');
    if (!res.ok()) return false;
    const data = await res.json();
    return Boolean(data?.missionProgressByMissionId?.[missionId]?.completedAt);
};

const showMissions = async (page, hand, base, api, missionId) => {
    await openSelection(page, base);
    await think(900, 1400);
    await dismissStartupModals(page, hand);
    await hand.click(page.locator('.selection-hub-tab[data-hub-view="missions"]'));
    await page.locator('[data-mission-grid] [data-mission-id]').first().waitFor({ timeout: 15000 });
    await think(1800, 2600);
    // Skim the list, then search for the mission and open it.
    const rows = await page.locator('[data-mission-grid] [data-mission-id]').all();
    for (const row of rows.slice(0, 3)) await hand.hover(row, [500, 900]);
    const missions = await (await api('/api/missions')).json().catch(() => ({}));
    const mission = (missions.missions || []).find((m) => m.missionId === missionId);
    if (mission) {
        await hand.type(page.locator('[data-mission-search]'), mission.title);
        await think(1000, 1500);
        const row = page.locator(`[data-mission-grid] [data-mission-id="${missionId}"]`).first();
        if (await row.count()) {
            await hand.click(row);
            await think(1500, 2200);
            await hand.hover(page.locator('[data-mission-detail]'), [3500, 5000]);
        }
    }
    log('Missions tab recorded.', mission ? `Showing "${mission.title}".` : '');
};

run().catch((error) => {
    log('Recorder failed:', error.stack || error.message);
    process.exitCode = 1;
});
