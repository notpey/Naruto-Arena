const express = require('express');

// ACP Statistics: accounts, activity, battles, supporters, characters and who is online.
module.exports = function createAdminStatisticsRouter(context = {}) {
    const router = express.Router();
    const { statistics } = context;
    const requireSession = typeof context.requireSession === 'function' ? context.requireSession : (req, res, next) => next();
    const adminOnly = (req, res, next) => {
        if (String(req.authUser?.role || '').trim().toLowerCase() !== 'admin') {
            return res.status(403).json({ error: 'Admin access required.' });
        }
        return next();
    };

    router.get('/statistics', requireSession, adminOnly, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            return res.json({ ok: true, ...(await statistics.overview()) });
        } catch (error) {
            console.error('Admin statistics error:', error);
            return res.status(500).json({ error: 'Unable to load statistics.' });
        }
    });

    router.get('/statistics/online', requireSession, adminOnly, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            const online = await statistics.onlineList();
            return res.json({ ok: true, generatedAt: new Date().toISOString(), online });
        } catch (error) {
            console.error('Admin online list error:', error);
            return res.status(500).json({ error: 'Unable to load who is online.' });
        }
    });

    router.get('/statistics/characters', requireSession, adminOnly, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            const result = await statistics.characters({
                mode: String(req.query?.mode || 'ladder'),
                period: String(req.query?.period || 'reset'),
                includeBots: req.query?.bots === '1',
            });
            return res.json({ ok: true, ...result });
        } catch (error) {
            console.error('Admin character statistics error:', error);
            return res.status(500).json({ error: 'Unable to load character statistics.' });
        }
    });

    return router;
};
