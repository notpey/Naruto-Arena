const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { fetchRemoteImage, isBlockedAddress, RemoteImageError } = require('../services/remoteImage');

test('private, loopback, link-local and metadata addresses are blocked; public ones are not', () => {
    [
        '127.0.0.1', '127.255.0.9', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1',
        '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255',
        '::1', '::', 'fe80::1', 'fd00::1', 'fc12:3456::1', 'ff02::1',
        '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:a9fe:a9fe', '64:ff9b::10.0.0.1', '[::1]',
        'not-an-ip',
    ].forEach((address) => assert.equal(isBlockedAddress(address), true, address));
    ['8.8.8.8', '1.1.1.1', '151.101.1.140', '172.32.0.1', '2606:4700:4700::1111', '::ffff:8.8.8.8']
        .forEach((address) => assert.equal(isBlockedAddress(address), false, address));
});

test('links that are not plain public http(s) are refused before any request', async () => {
    for (const url of ['ftp://example.com/a.png', 'file:///etc/passwd', 'javascript:alert(1)', 'not a url',
        'http://user:pass@example.com/a.png', 'http://127.0.0.1/a.png', 'http://[::1]/a.png',
        'http://169.254.169.254/latest/meta-data/', 'http://0x7f.1/a.png']) {
        await assert.rejects(fetchRemoteImage(url), RemoteImageError, url);
    }
});

test('a hostname that resolves to this machine is refused and never contacted', async () => {
    let hits = 0;
    const server = http.createServer((req, res) => {
        hits += 1;
        res.writeHead(200, { 'Content-Type': 'image/png' });
        res.end(Buffer.alloc(10));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    try {
        await assert.rejects(fetchRemoteImage(`http://localhost:${port}/a.png`), RemoteImageError);
        assert.equal(hits, 0, 'the local server must not receive the request');
    } finally {
        server.close();
    }
});
