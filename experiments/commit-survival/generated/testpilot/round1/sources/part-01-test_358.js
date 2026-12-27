let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[12].update', function(done) {
        // Grab the 13th entropy pool (index 12)
        const pool = node_forge.random.pools[12];
        // Verify the pool object exists
        assert(pool, 'Entropy pool at index 12 should exist');

        // The pool stores its entropy in a `seed` array (if present)
        const initialSeedLength = Array.isArray(pool.seed) ? pool.seed.length : 0;

        // Message to feed into the pool
        const msg = 'forge-test-message';
        // Update the pool with the message using UTF-8 encoding
        pool.update(msg, 'utf8');

        // Expected number of bytes added (UTF‑8 byte length of the message)
        const expectedIncrease = Buffer.byteLength(msg, 'utf8');

        // New seed length after the update
        const newSeedLength = Array.isArray(pool.seed) ? pool.seed.length : 0;

        // The seed length should have increased by the exact number of bytes added
        assert.strictEqual(
            newSeedLength,
            initialSeedLength + expectedIncrease,
            'Pool seed length should increase by the number of bytes supplied to update'
        );

        done();
    });
});