let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.random.pools[19].update', function (done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[19];

        // ---- Reset the pool's internal entropy buffer ----
        // node‑forge stores entropy as a binary string, not an array.
        // To make the test deterministic we clear it (and keep a copy
        // so we can restore it after the test finishes).
        const originalEntropy = pool.entropy;
        pool.entropy = '';

        // Record length before the update
        const before = pool.entropy.length;

        const msg = 'hello world';
        const encoding = 'utf8';

        // Call update – it should return the pool itself
        const result = pool.update(msg, encoding);
        const after = pool.entropy.length;

        // Verify the return value
        assert.strictEqual(result, pool, 'update should return the pool object');

        // Verify that entropy increased
        assert(after > before, 'entropy should increase after update');

        // The amount added should equal the number of bytes of the message
        // For UTF‑8 strings, each character in this simple ASCII string is one byte
        assert.strictEqual(
            after - before,
            Buffer.from(msg, encoding).length,
            'entropy increase should match the byte length of the message'
        );

        // ---- Restore the original entropy so we don't affect other tests ----
        pool.entropy = originalEntropy;

        done();
    });
});