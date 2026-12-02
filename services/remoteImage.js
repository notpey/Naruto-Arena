// Downloads an image from a link a player gave us (avatar, clan avatar, background) without
// letting that link reach anything private. The server must never be tricked into requesting
// its own machine, the hosting network or cloud metadata addresses (server-side request forgery).
//
// - Only http and https links.
// - Every address a hostname resolves to is checked at connect time, so a name can't pass the
//   check and then switch to an internal address (DNS rebinding). Redirects are checked the same way.
// - At most 3 redirects, 10 seconds and 8 MB.
const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 10_000;
const MAX_BYTES = 8 * 1024 * 1024;

class RemoteImageError extends Error {}

const ipv4ToNumber = (address) => address.split('.').reduce((total, part) => (total * 256) + Number(part), 0);
const inIpv4Range = (address, base, bits) => {
    const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    return ((ipv4ToNumber(address) & mask) >>> 0) === ((ipv4ToNumber(base) & mask) >>> 0);
};
const BLOCKED_IPV4 = [
    ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
    ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
    ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
];

// True for any address that isn't an ordinary public internet address.
const isBlockedAddress = (rawAddress) => {
    const address = String(rawAddress || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
    if (net.isIPv4(address)) return BLOCKED_IPV4.some(([base, bits]) => inIpv4Range(address, base, bits));
    if (!net.isIPv6(address)) return true;
    // IPv4 written inside IPv6 (::ffff:10.0.0.1, ::10.0.0.1): judge the IPv4 part.
    const embedded = address.match(/(\d{1,3}(?:\.\d{1,3}){3})$/);
    if (embedded) return isBlockedAddress(embedded[1]);
    const mapped = address.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (mapped) {
        const high = parseInt(mapped[1], 16);
        const low = parseInt(mapped[2], 16);
        return isBlockedAddress(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
    }
    if (address === '::' || address === '::1') return true;
    const first = parseInt(address.split(':')[0] || '0', 16);
    return (first & 0xfe00) === 0xfc00 // unique local fc00::/7
        || (first & 0xffc0) === 0xfe80 // link-local fe80::/10
        || (first & 0xff00) === 0xff00 // multicast ff00::/8
        || first === 0x2001 && parseInt(address.split(':')[1] || '0', 16) === 0x0db8 // documentation
        || first === 0x0064; // 64:ff9b::/96 NAT64 can reach IPv4 internals
};

// dns.lookup replacement handed to http(s).request: refuses names that resolve anywhere private.
const guardedLookup = (hostname, options, callback) => {
    dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
        if (error) return callback(error);
        const list = Array.isArray(addresses) ? addresses : [];
        if (!list.length || list.some((entry) => isBlockedAddress(entry.address))) {
            return callback(new RemoteImageError('That link points somewhere the server can\'t fetch from.'));
        }
        if (options && options.all) return callback(null, list);
        return callback(null, list[0].address, list[0].family);
    });
};

const parseLink = (url) => {
    let parsed;
    try {
        parsed = new URL(String(url || ''));
    } catch (error) {
        throw new RemoteImageError('That isn\'t a valid link.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new RemoteImageError('Links must start with http:// or https://.');
    }
    if (parsed.username || parsed.password) {
        throw new RemoteImageError('Links can\'t contain a username or password.');
    }
    // Literal IP addresses are checked here; hostnames are checked when they resolve.
    if (net.isIP(parsed.hostname.replace(/^\[|\]$/g, '')) && isBlockedAddress(parsed.hostname)) {
        throw new RemoteImageError('That link points somewhere the server can\'t fetch from.');
    }
    return parsed;
};

const requestOnce = (parsed, deadline) => new Promise((resolve, reject) => {
    const client = parsed.protocol === 'https:' ? https : http;
    const remaining = Math.max(1, deadline - Date.now());
    const request = client.get(parsed, {
        lookup: guardedLookup,
        timeout: remaining,
        headers: { 'User-Agent': 'Naruto-Arena image check', Accept: 'image/*' },
    }, (response) => {
        const status = response.statusCode || 0;
        if ([301, 302, 303, 307, 308].includes(status)) {
            response.resume();
            const location = response.headers.location;
            if (!location) return reject(new RemoteImageError('Invalid image response.'));
            return resolve({ redirect: new URL(location, parsed).toString() });
        }
        if (status < 200 || status >= 300) {
            response.resume();
            return reject(new RemoteImageError('Image URL could not be reached.'));
        }
        const contentType = String(response.headers['content-type'] || '').toLowerCase();
        if (!contentType.startsWith('image/')) {
            response.resume();
            return reject(new RemoteImageError('URL must point directly to an image.'));
        }
        if (Number(response.headers['content-length']) > MAX_BYTES) {
            response.destroy();
            return reject(new RemoteImageError('That image is too large.'));
        }
        const chunks = [];
        let size = 0;
        response.on('data', (chunk) => {
            size += chunk.length;
            if (size > MAX_BYTES) {
                response.destroy();
                reject(new RemoteImageError('That image is too large.'));
                return;
            }
            chunks.push(chunk);
        });
        response.on('end', () => resolve({ buffer: Buffer.concat(chunks) }));
        response.on('error', () => reject(new RemoteImageError('Image URL could not be reached.')));
        return undefined;
    });
    request.on('timeout', () => request.destroy(new RemoteImageError('The image took too long to load.')));
    request.on('error', (error) => reject(error instanceof RemoteImageError
        ? error
        : new RemoteImageError('Image URL could not be reached.')));
});

// Returns the image bytes, or throws a RemoteImageError with a message safe to show the player.
const fetchRemoteImage = async (url) => {
    const deadline = Date.now() + TIMEOUT_MS;
    let next = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
        const result = await requestOnce(parseLink(next), deadline);
        if (result.buffer) return result.buffer;
        next = result.redirect;
    }
    throw new RemoteImageError('Too many redirects.');
};

module.exports = { fetchRemoteImage, isBlockedAddress, RemoteImageError, MAX_BYTES };
