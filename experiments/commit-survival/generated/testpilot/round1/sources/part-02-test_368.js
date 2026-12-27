let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[11].update', function(done) {
        try {
            // Grab the specific entropy pool
            const pool = node_forge.random.pools[11];
            // Ensure the pool object exists and has an entropy property
            assert(pool, 'Entropy pool should exist');
            assert(typeof pool.entropy === 'number', 'Pool should have an entropy number');

            // Record the initial entropy value
            const initialEntropy = pool.entropy;

            // Update the pool with a known string and explicit encoding
            const testString = 'forge-test-string';
            pool.update(testString, 'utf8');

            // After update, entropy should have increased
            const updatedEntropy = pool.entropy;
            assert(updatedEntropy > initialEntropy, 'Entropy should increase after update');

            // The update method should not return a value (i.e., undefined)
            const returnValue = pool.update('another', 'utf8');
            assert.strictEqual(returnValue, undefined, 'update should return undefined');

            done();
        } catch (err) {
            done(err);
        }
    });
});