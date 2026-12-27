let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[7].start', function(done) {
        // Grab the 8th entropy pool (index 7)
        const pool = node_forge.random.pools[7];
        // Ensure the pool exists
        assert(pool, 'Entropy pool 7 should exist');

        // Call start() – it should not throw and should set the internal flag
        pool.start();

        // Verify that the pool reports being started
        // Different versions may expose the flag as _started or started
        const startedFlag = (typeof pool._started !== 'undefined') ? pool._started :
                            (typeof pool.started !== 'undefined') ? pool.started : undefined;
        assert.strictEqual(startedFlag, true, 'Pool should be marked as started');

        // Record current entropy length (if any)
        const beforeEntropy = typeof pool._entropyLength === 'number' ? pool._entropyLength : 0;

        // Add some deterministic entropy to the pool
        const testBuffer = node_forge.util.createBuffer('test');
        // The second argument is the estimated entropy bits; 0 is fine for this test
        pool.addEntropy(testBuffer, 0);

        // Verify that the entropy length increased
        const afterEntropy = typeof pool._entropyLength === 'number' ? pool._entropyLength : 0;
        assert(afterEntropy > beforeEntropy, 'Entropy length should increase after adding entropy');

        done();
    });
});