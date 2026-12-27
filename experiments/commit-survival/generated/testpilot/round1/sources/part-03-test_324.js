let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[7].digest', function(done) {
        // Obtain the 8th entropy pool (index 7)
        const pool = node_forge.random.pools[7];
        assert(pool, 'Expected pool at index 7 to exist');

        // Compute a digest from the pool
        const digest = pool.digest();
        assert(digest, 'Digest object should be returned');

        // The digest should expose a toHex() method
        assert.strictEqual(typeof digest.toHex, 'function', 'Digest should have a toHex method');

        // Convert the digest to a hex string and perform basic sanity checks
        const hex = digest.toHex();
        assert.strictEqual(typeof hex, 'string', 'Hex representation should be a string');
        assert.ok(/^[0-9a-f]+$/.test(hex), 'Hex string should contain only lowercase hex characters');
        assert.ok(hex.length % 2 === 0, 'Hex string length should be even');

        // A second digest call should produce the same value (the pool state hasn't changed)
        const digest2 = pool.digest();
        const hex2 = digest2.toHex();
        assert.strictEqual(hex, hex2, 'Two successive digests should be identical because the pool state is unchanged');

        done();
    });
});