let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[6].update', function(done) {
        // Grab the 7th entropy pool (index 6)
        const pool = node_forge.random.pools[6];

        // Record the initial entropy (bits) reported by the pool.
        // Some implementations may start with undefined, so coerce to 0.
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Update the pool with a known UTF‑8 string.
        const msg = 'forge';
        const result = pool.update(msg, 'utf8');

        // The update method should return the pool itself (chainable).
        assert.strictEqual(result, pool, 'update should return the pool object');

        // Expected entropy increase: each UTF‑8 character contributes 8 bits.
        const expectedIncrease = msg.length * 8;

        // Verify that the pool's entropy increased by at least the expected amount.
        // Some implementations may add a little extra entropy, so we use >=.
        const newEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert.ok(
            newEntropy >= initialEntropy + expectedIncrease,
            `entropy should increase by at least ${expectedIncrease} bits`
        );

        // Also test binary encoding with a Buffer.
        const binaryMsg = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
        const beforeBinary = typeof pool.entropy === 'number' ? pool.entropy : 0;
        pool.update(binaryMsg, 'binary');
        const afterBinary = typeof pool.entropy === 'number' ? pool.entropy : 0;
        const binaryIncrease = binaryMsg.length * 8;
        assert.ok(
            afterBinary >= beforeBinary + binaryIncrease,
            `binary entropy should increase by at least ${binaryIncrease} bits`
        );

        done();
    });
});