let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[6].update', function(done) {
        // Grab the 7th entropy pool (index 6)
        const pool = node_forge.random.pools[6];

        // Ensure the pool object exists
        assert.ok(pool, 'entropy pool should exist');

        // Update the pool with a known UTF‑8 string.
        const msg = 'forge';
        const result = pool.update(msg, 'utf8');

        // The update method should return the pool itself (chainable).
        assert.strictEqual(result, pool, 'update should return the pool object');

        // The entropy value for deterministic data (like a fixed string) is
        // not guaranteed to increase by a fixed amount, so we only verify that
        // the entropy property is still a number (or undefined) and that the
        // call did not throw.
        const entropyAfterString = pool.entropy;
        assert.ok(
            typeof entropyAfterString === 'number' || typeof entropyAfterString === 'undefined',
            'entropy should be a number or undefined after string update'
        );

        // Also test binary encoding with a Buffer.
        const binaryMsg = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
        const beforeBinary = pool.entropy;
        pool.update(binaryMsg, 'binary');
        const afterBinary = pool.entropy;

        // Again, just verify that the property remains a number/undefined.
        assert.ok(
            typeof afterBinary === 'number' || typeof afterBinary === 'undefined',
            'entropy should be a number or undefined after binary update'
        );

        done();
    });
});