let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[27].update', function(done) {
        try {
            // Grab the specific entropy pool
            const pool = node_forge.random.pools[27];
            // Ensure the pool object and its update method exist
            assert.ok(pool, 'Pool should exist');
            assert.strictEqual(typeof pool.update, 'function', 'Pool should have an update method');

            // Record the entropy count before the update (default to 0 if undefined)
            const beforeEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

            // Perform an update with a known string and encoding
            const testMsg = 'unit-test-message';
            pool.update(testMsg, 'utf8');

            // After update, the pool should have increased its entropy count
            const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
            assert.ok(afterEntropy > beforeEntropy, 'Entropy should increase after update');

            // Additional sanity check: calling update with a Buffer (binary) should not throw
            const binaryData = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
            pool.update(binaryData, 'binary');

            // If we reach this point, the test succeeded
            done();
        } catch (err) {
            done(err);
        }
    });
});