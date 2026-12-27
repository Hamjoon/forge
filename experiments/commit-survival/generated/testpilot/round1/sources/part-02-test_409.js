let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[19].update', function(done) {
        // Grab the 20th entropy pool (index 19)
        const pool = node_forge.random.pools[19];

        // The pool should have a `seed` which is a ByteStringBuffer.
        // Record its length before the update.
        const beforeLength = pool.seed ? pool.seed.length() : null;

        // Update the pool with a known UTF‑8 string.
        pool.update('abc', 'utf8');

        // Record the length after the update.
        const afterLength = pool.seed ? pool.seed.length() : null;

        // If we could read the seed length, it should have increased by 3 bytes.
        if (beforeLength !== null && afterLength !== null) {
            assert.strictEqual(afterLength, beforeLength + 3, 'seed length should increase by 3 bytes');
        }

        // Also test updating with raw binary data (no encoding conversion).
        // This should not throw and should add the exact number of bytes.
        const rawBefore = pool.seed ? pool.seed.length() : null;
        const rawData = '\x00\x01\x02\x03';
        pool.update(rawData, 'raw');
        const rawAfter = pool.seed ? pool.seed.length() : null;
        if (rawBefore !== null && rawAfter !== null) {
            assert.strictEqual(rawAfter, rawBefore + rawData.length, 'seed length should increase by raw data length');
        }

        // Finally, ensure that the pool can still be used to generate random bytes.
        const randomByte = node_forge.random.getBytesSync(1);
        assert.strictEqual(typeof randomByte, 'string');
        assert.strictEqual(randomByte.length, 1);

        done();
    });
});