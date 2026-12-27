let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[28].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[28];
        assert(pool, 'Pool 28 should exist');

        // Obtain a digest object from the pool
        const digest = pool.digest();
        assert(digest, 'Digest should be returned');

        // The digest object should expose typical MD methods
        assert.strictEqual(typeof digest.getBytes, 'function', 'digest.getBytes should be a function');
        assert.strictEqual(typeof digest.toHex, 'function', 'digest.toHex should be a function');

        // Convert the digest to a hex string and perform basic sanity checks
        const hex = digest.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex output should be a string');

        // Node‑forge uses SHA‑256 for the pool digest, which yields 32 bytes → 64 hex chars
        assert.strictEqual(hex.length, 64, 'SHA‑256 hex string should be 64 characters long');
        assert(/^[0-9a-f]+$/.test(hex), 'Hex string should contain only hexadecimal characters');

        done();
    });
});