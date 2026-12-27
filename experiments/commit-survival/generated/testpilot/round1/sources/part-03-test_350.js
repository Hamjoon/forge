let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[14].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[14];
        assert(pool, 'Pool 14 should exist');

        // Preserve the original seed (may be undefined on a fresh instance)
        const originalSeed = pool.seed || '';

        // ---- UTF‑8 update ----------------------------------------------------
        // Feed a known UTF‑8 string into the pool
        pool.update('hello world', 'utf8');

        // The seed should have changed after the update
        const afterUtf8Seed = pool.seed || '';
        assert.notStrictEqual(
            afterUtf8Seed,
            originalSeed,
            'Seed should change after a UTF‑8 update'
        );

        // ---- Binary update ----------------------------------------------------
        // Create a binary string (Node Buffer → binary string)
        const binaryData = Buffer.from([0x00, 0xFF, 0x7A]).toString('binary');

        // Record seed before the binary update
        const seedBeforeBinary = pool.seed || '';

        // Feed the binary data into the pool
        pool.update(binaryData, 'binary');

        // The seed should change again after the binary update
        const seedAfterBinary = pool.seed || '';
        assert.notStrictEqual(
            seedAfterBinary,
            seedBeforeBinary,
            'Seed should change after a binary update'
        );

        done();
    });
});