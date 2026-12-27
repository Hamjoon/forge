let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[8].digest', function(done) {
        // Use a known input string
        const input = 'The quick brown fox jumps over the lazy dog';

        // Reset the pool to a clean state
        const pool = node_forge.random.pools[8];
        pool.start();               // clears any previous state
        pool.update(input);         // feed the known data

        // Compute the digest using the pool's digest method
        const poolDigestHex = pool.digest().toHex();

        // Compute the expected SHA-256 digest using the regular md API
        const expectedDigestHex = node_forge.md.sha256.create()
            .update(input)
            .digest()
            .toHex();

        // Verify that both digests match
        assert.strictEqual(poolDigestHex, expectedDigestHex, 'Digest from random pool should match SHA-256 of the input');

        done();
    });
});