let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[23].update', function(done) {
        try {
            // Grab the pool we want to test
            const pool = node_forge.random.pools[23];
            assert(pool, 'Pool 23 should exist');

            // Helper to get the current amount of entropy stored in the pool
            const getEntropyCount = () => {
                // Different versions of node-forge expose the count differently
                if (typeof pool.entropyLength === 'number') {
                    return pool.entropyLength;
                }
                if (Array.isArray(pool.entropy)) {
                    return pool.entropy.length;
                }
                // Fallback – treat as zero if we cannot determine
                return 0;
            };

            // Record the initial entropy count
            const initialCount = getEntropyCount();

            // Update the pool with a UTF‑8 string
            const msg = 'test entropy data';
            pool.update(msg, 'utf8');

            // Verify that the entropy count increased
            const afterStringCount = getEntropyCount();
            assert(afterStringCount > initialCount, 'entropy count should increase after string update');

            // Record count before binary update
            const beforeBinaryCount = getEntropyCount();

            // Update the pool with binary data (Buffer)
            const binMsg = Buffer.from([0x00, 0xFF, 0xAA, 0x55]);
            pool.update(binMsg, 'binary');

            // Verify that the entropy count increased again
            const afterBinaryCount = getEntropyCount();
            assert(afterBinaryCount > beforeBinaryCount, 'entropy count should increase after binary update');

            done();
        } catch (err) {
            done(err);
        }
    });
});