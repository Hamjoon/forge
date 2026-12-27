let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[11].update', function(done) {
        try {
            // Grab the specific entropy pool
            const pool = node_forge.random.pools[11];

            // Ensure the pool object exists and has an update method
            assert(pool, 'Entropy pool should exist');
            assert(typeof pool.update === 'function', 'Pool should have an update method');

            // Call update with a known string and explicit encoding – it should not throw
            const testString = 'forge-test-string';
            const returnValue1 = pool.update(testString, 'utf8');
            assert.strictEqual(returnValue1, undefined, 'update should return undefined');

            // Call update again with a different string – also should return undefined
            const returnValue2 = pool.update('another', 'utf8');
            assert.strictEqual(returnValue2, undefined, 'update should return undefined');

            // If we reach this point, the update method behaved as expected
            done();
        } catch (err) {
            done(err);
        }
    });
});