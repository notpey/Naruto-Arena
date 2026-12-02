const crypto = require('node:crypto');

// Refer-a-Friend. A player shares a link with their referral code. An account made through it
// remembers who referred it. Once the new player finishes enough ladder or quick battles, both
// players get Blood, automatically. Each referrer is paid for a limited number of friends a
// month; the friend is always paid.
const REFERRAL_RULES = {
    battlesNeeded: 10,
    // A battle only counts once the friend has taken this many turns in it, so queueing and
    // surrendering straight away doesn't count.
    minTurnsPerBattle: 3,
    friendBlood: 1,
    referrerBlood: 1,
    referrerMonthlyCap: 10,
};
const COUNTED_MODES = new Set(['ladder', 'quick']);
const LEDGER_LIMIT = 50;
// No 0/O or 1/I/L, so a code read aloud or typed by hand is not mistaken.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;
const CODE_PATTERN = /^[A-HJ-KM-NP-Z2-9]{8}$/;

const normalizeReferralCode = (value) => {
    const code = String(value || '').trim().toUpperCase();
    return CODE_PATTERN.test(code) ? code : '';
};

const createReferralCode = (randomInt = crypto.randomInt) =>
    Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

const monthKey = (date) => date.toISOString().slice(0, 7);

const ledgerEntry = (amount, reason, at) => ({ $each: [{ at, amount, reason }], $slice: -LEDGER_LIMIT });

const createReferralService = ({ getUsersCollection, now = () => new Date(), randomInt = crypto.randomInt } = {}) => {
    const users = () => {
        const collection = getUsersCollection();
        if (!collection) throw new Error('Referral storage is unavailable.');
        return collection;
    };

    // The player's code, made the first time they open the Refer-a-Friend page.
    const ensureCode = async (user) => {
        if (normalizeReferralCode(user?.referralCode)) return user.referralCode;
        for (let attempt = 0; attempt < 6; attempt += 1) {
            const code = createReferralCode(randomInt);
            const taken = await users().findOne({ referralCode: code }, { projection: { _id: 1 } });
            if (taken) continue;
            const result = await users().updateOne(
                { _id: user._id, referralCode: { $exists: false } },
                { $set: { referralCode: code } }
            );
            if (result.modifiedCount === 1) return code;
            const fresh = await users().findOne({ _id: user._id }, { projection: { referralCode: 1 } });
            if (normalizeReferralCode(fresh?.referralCode)) return fresh.referralCode;
        }
        throw new Error('Could not create a referral code.');
    };

    const findReferrer = async (code) => {
        const normalized = normalizeReferralCode(code);
        if (!normalized) return null;
        return users().findOne({ referralCode: normalized }, { projection: { _id: 1, username: 1 } });
    };

    // What a new account stores about who referred it, or null for a bad or missing code.
    const resolveSignupReferral = async (code) => {
        const referrer = await findReferrer(code);
        if (!referrer) return null;
        return {
            referrerId: referrer._id,
            referrerUsername: referrer.username,
            code: normalizeReferralCode(code),
            joinedAt: now(),
            battles: 0,
            status: 'pending',
        };
    };

    // Pays the friend, then the referrer if they are under this month's cap.
    const payOut = async (friend) => {
        const at = now();
        const referral = friend.referral || {};
        const claimed = await users().updateOne(
            { _id: friend._id, 'referral.status': 'pending' },
            {
                $set: { 'referral.status': 'paid', 'referral.paidAt': at },
                $inc: { 'profile.blood': REFERRAL_RULES.friendBlood },
                $push: { bloodLedger: ledgerEntry(REFERRAL_RULES.friendBlood, `Refer-a-Friend: finished ${REFERRAL_RULES.battlesNeeded} battles (invited by ${referral.referrerUsername || 'a friend'})`, at) },
            }
        );
        if (claimed.modifiedCount !== 1) return { paid: false };

        const month = monthKey(at);
        const reward = {
            $inc: {
                'profile.blood': REFERRAL_RULES.referrerBlood,
                'referralStats.totalPaid': 1,
                'referralStats.bloodEarned': REFERRAL_RULES.referrerBlood,
            },
            $push: { bloodLedger: ledgerEntry(REFERRAL_RULES.referrerBlood, `Refer-a-Friend: ${friend.username} finished ${REFERRAL_RULES.battlesNeeded} battles`, at) },
        };
        let referrerPaid = false;
        if (referral.referrerId) {
            const sameMonth = await users().updateOne(
                { _id: referral.referrerId, 'referralStats.month': month, 'referralStats.paidThisMonth': { $lt: REFERRAL_RULES.referrerMonthlyCap } },
                { ...reward, $inc: { ...reward.$inc, 'referralStats.paidThisMonth': 1 } }
            );
            referrerPaid = sameMonth.modifiedCount === 1;
            if (!referrerPaid) {
                const newMonth = await users().updateOne(
                    { _id: referral.referrerId, 'referralStats.month': { $ne: month } },
                    { ...reward, $set: { 'referralStats.month': month, 'referralStats.paidThisMonth': 1 } }
                );
                referrerPaid = newMonth.modifiedCount === 1;
            }
        }
        await users().updateOne({ _id: friend._id }, { $set: { 'referral.referrerPaid': referrerPaid } });
        return { paid: true, referrerPaid };
    };

    // Called once per finished match for each player in it.
    const recordBattle = async ({ mode, username, turns }) => {
        if (!COUNTED_MODES.has(mode) || !username) return null;
        if ((Number(turns) || 0) < REFERRAL_RULES.minTurnsPerBattle) return null;
        const counted = await users().findOneAndUpdate(
            { username, 'referral.status': 'pending' },
            { $inc: { 'referral.battles': 1 } },
            { returnDocument: 'after', projection: { _id: 1, username: 1, referral: 1 } }
        );
        const friend = counted && Object.prototype.hasOwnProperty.call(counted, 'value') ? counted.value : counted;
        if (!friend || !friend.referral) return null;
        if ((Number(friend.referral.battles) || 0) < REFERRAL_RULES.battlesNeeded) {
            return { battles: friend.referral.battles, paid: false };
        }
        return { battles: friend.referral.battles, ...(await payOut(friend)) };
    };

    // Everything the Refer-a-Friend page shows.
    const describe = async (user) => {
        const code = await ensureCode(user);
        const friends = await users()
            .find({ 'referral.referrerId': user._id }, { projection: { username: 1, referral: 1 } })
            .sort({ 'referral.joinedAt': -1 })
            .limit(200)
            .toArray();
        const stats = user.referralStats || {};
        const month = monthKey(now());
        const paidThisMonth = stats.month === month ? Number(stats.paidThisMonth) || 0 : 0;
        return {
            code,
            rules: { ...REFERRAL_RULES },
            friends: friends.map((friend) => ({
                username: friend.username,
                joinedAt: friend.referral?.joinedAt || null,
                battles: Math.min(REFERRAL_RULES.battlesNeeded, Number(friend.referral?.battles) || 0),
                status: friend.referral?.status === 'paid' ? 'paid' : 'pending',
                paidAt: friend.referral?.paidAt || null,
                referrerPaid: friend.referral?.referrerPaid !== false,
            })),
            totals: {
                joined: friends.length,
                paid: friends.filter((friend) => friend.referral?.status === 'paid').length,
                bloodEarned: Number(stats.bloodEarned) || 0,
                paidThisMonth,
                monthlyRemaining: Math.max(0, REFERRAL_RULES.referrerMonthlyCap - paidThisMonth),
            },
        };
    };

    return { ensureCode, findReferrer, resolveSignupReferral, recordBattle, describe };
};

module.exports = { REFERRAL_RULES, normalizeReferralCode, createReferralCode, createReferralService };
