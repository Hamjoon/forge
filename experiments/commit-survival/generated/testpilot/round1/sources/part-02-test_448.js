let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[27].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[27];

        // Ensure the pool object has the expected shape
        assert.ok(pool, 'Pool 27 should exist');
        assert.strictEqual(typeof pool.update, 'function', 'Pool should have an update method');
        assert.strictEqual(typeof pool.entropy, 'number', 'Pool should expose an entropy count');

        // Record the initial entropy count
        const initialEntropy = pool.entropy;

        // Update the pool with a known UTF‑8 string
        const testString = 'abcd'; // 4 characters -> 4 bytes -> 32 bits of entropy
        pool.update(testString, 'utf8');

        // Verify that entropy increased by the expected amount
        const afterUtf8 = pool.entropy;
        assert.strictEqual(afterUtf8, initialEntropy + 32,
            `Entropy should increase by 32 bits after UTF‑8 update (got ${afterUtf8 - initialEntropy})`);

        // Update the pool with raw binary data (no encoding argument)
        const binaryData = '\x01\x02'; // 2 bytes -> 16 bits of entropy
        const beforeBinary = pool.entropy;
        pool.update(binaryData); // encoding omitted

        // Verify that entropy increased by the expected amount again
        const afterBinary = pool.entropy;
        assert.strictEqual(afterBinary, beforeBinary + 16,
            `Entropy should increase by 16 bits after binary update (got ${afterBinary - beforeBinary})`);

        done();
    });
});