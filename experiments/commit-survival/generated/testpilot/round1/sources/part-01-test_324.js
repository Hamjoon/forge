let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[4] entropy update', function(done) {
        try {
            const pool = node_forge.random.pools[4];
            // Verify the pool exists
            assert(pool, 'Pool 4 should exist');

            // Capture the original seed (may be undefined or empty)
            const originalSeed = pool.seed || '';
            const originalLength = originalSeed.length;

            // Message to feed into the pool
            const msg = 'abcd';
            // Convert the message to a UTF‑8 byte string (node-forge works with raw byte strings)
            const msgBytes = node_forge.util.encodeUtf8(msg);

            // Add entropy to pool 4 using the public API
            // `addEntropy` takes a byte string and the pool index.
            node_forge.random.addEntropy(msgBytes, 4);

            // After update, the seed should be defined and changed
            const newSeed = pool.seed;
            assert(newSeed, 'Seed should be defined after update');

            // Verify the seed length increased by the message byte length
            const newLength = newSeed.length;
            assert.strictEqual(
                newLength,
                originalLength + msgBytes.length,
                'Seed length should increase by the message length'
            );

            // Ensure the seed content actually changed
            assert.notStrictEqual(newSeed, originalSeed, 'Seed should differ after update');

            done();
        } catch (e) {
            done(e);
        }
    });
});