const express = require('express');
const { normalizeReferralCode } = require('../services/referrals');

// Refer-a-Friend. The page shows the player's link and their invited friends; the invitation
// lookup lets the sign-up form say who sent the link. Payouts happen on their own as battles end.
module.exports = function createReferralsRouter({ referralService, requireSession, usersCollection }) {
    const router = express.Router();

    router.get('/api/referrals', requireSession, async (req, res) => {
        res.set('Cache-Control', 'no-store');
        try {
            const user = await usersCollection.findOne({ username: req.authUser.username });
            if (!user) return res.status(404).json({ error: 'User not found.' });
            return res.json({ ok: true, ...(await referralService.describe(user)) });
        } catch (error) {
            console.error('Referral page error:', error);
            return res.status(500).json({ error: 'Unable to load your referrals.' });
        }
    });

    router.get('/api/referrals/invite/:code', async (req, res) => {
        try {
            const code = normalizeReferralCode(req.params.code);
            const referrer = code ? await referralService.findReferrer(code) : null;
            if (!referrer) return res.status(404).json({ error: 'That invitation link is not valid.' });
            return res.json({ ok: true, code, referrer: referrer.username });
        } catch (error) {
            console.error('Referral invite lookup error:', error);
            return res.status(500).json({ error: 'Unable to check that invitation.' });
        }
    });

    return router;
};
