let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.md.algorithms.sha256.create', function(done) {
        // Message to hash
        const msg = 'The quick brown fox jumps over the lazy dog';

        // Expected SHA-256 using Node's built‑in crypto module
        const crypto = require('crypto');
        const expectedHex = crypto.createHash('sha256').update(msg, 'utf8').digest('hex');

        // Create a SHA-256 digest with node-forge
        const md = node_forge.md.sha256.create();
        md.update(msg, 'utf8');
        const digestHex = md.digest().toHex();

        // Verify the digest matches the expected value
        assert.strictEqual(digestHex, expectedHex, 'SHA-256 digest does not match expected value');

        // Verify the raw byte length is 32 bytes (256 bits)
        const digestBytes = md.digest().getBytes();
        assert.strictEqual(digestBytes.length, 32, 'SHA-256 digest length should be 32 bytes');

        done();
    });
});