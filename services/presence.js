// Who is online right now, kept in memory from signed-in requests (no database writes).
// A player counts as online when the server heard from them within the window.
const DEFAULT_WINDOW_MS = 3 * 60 * 1000;

// Friendly names for the pages players can be on.
const PAGE_LABELS = {
    'selection.html': 'Game menu',
    'ingame.html': 'Battle screen',
    'tower.html': 'The Tower',
    'index.html': 'Website home',
    '': 'Website home',
    'news.html': 'News',
    'leaderboards.html': 'Ladders',
    'missions.html': 'Missions',
    'profile.html': 'A profile page',
    'clanprofile.html': 'A clan page',
    'clanwars.html': 'Clan wars',
    'clanpanel.html': 'Clan panel',
    'manual.html': 'Game manual',
    'legal.html': 'Privacy and terms',
    'charactersandskills.html': 'Characters & skills',
    'admin.html': 'Admin control panel',
    'statistics.html': 'Admin: statistics',
    'playeraccounts.html': 'Admin: player accounts',
    'editmission.html': 'Admin: mission editor',
    'charactereditor.html': 'Admin: character editor',
    'newspost.html': 'Admin: news',
};

const pageFromUrl = (value) => {
    if (typeof value !== 'string' || !value) return null;
    try {
        const name = decodeURIComponent(new URL(value, 'http://local').pathname.split('/').pop() || '').toLowerCase();
        const page = name && !name.includes('.') ? `${name}.html` : name;
        return { page, label: PAGE_LABELS[page] || 'Website' };
    } catch {
        return null;
    }
};

function createPresenceTracker({ windowMs = DEFAULT_WINDOW_MS, now = () => Date.now() } = {}) {
    const seen = new Map(); // usernameLower -> { username, lastSeenAt, page, label, since }

    function touch(username, { referer = '', path = '', label = '' } = {}) {
        const name = typeof username === 'string' ? username.trim() : '';
        if (!name) return;
        const key = name.toLowerCase();
        const at = now();
        const previous = seen.get(key);
        // A session that went quiet past the window starts a new visit.
        const since = previous && at - previous.lastSeenAt <= windowMs ? previous.since : at;
        const fromReferer = pageFromUrl(referer);
        const towerCall = typeof path === 'string' && path.startsWith('/api/tower');
        const page = towerCall ? 'tower.html' : fromReferer ? fromReferer.page : previous?.page || '';
        const pageLabel = towerCall ? PAGE_LABELS['tower.html'] : fromReferer ? fromReferer.label : previous?.label || 'Website';
        seen.set(key, {
            username: name,
            lastSeenAt: at,
            since,
            page,
            // A known page keeps its friendly name; otherwise the page's own label, if it sent one.
            label: (PAGE_LABELS[page] && (towerCall || fromReferer)) ? pageLabel
                : String(label || '').trim().slice(0, 80) || pageLabel,
        });
    }

    function isOnline(username) {
        const entry = seen.get(String(username || '').trim().toLowerCase());
        return Boolean(entry && now() - entry.lastSeenAt <= windowMs);
    }

    function list() {
        const at = now();
        const online = [];
        for (const [key, entry] of seen) {
            if (at - entry.lastSeenAt > windowMs) {
                // Forget sessions long gone so the map stays small.
                if (at - entry.lastSeenAt > windowMs * 20) seen.delete(key);
                continue;
            }
            online.push({ ...entry });
        }
        return online.sort((a, b) => a.username.localeCompare(b.username));
    }

    function lastSeen(username) {
        const entry = seen.get(String(username || '').trim().toLowerCase());
        return entry ? new Date(entry.lastSeenAt) : null;
    }

    return { touch, isOnline, list, lastSeen, windowMs };
}

module.exports = { createPresenceTracker, pageFromUrl, PAGE_LABELS, DEFAULT_WINDOW_MS };
