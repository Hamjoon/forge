let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[7].start', function(done) {
        // Grab the 8th entropy pool (index 7)
        const pool = node_forge.random.pools[7];
        // Ensure the pool exists
        assert(pool, 'Entropy pool 7 should exist');

        // Call start() – it should not throw.
        // In newer versions start() returns a Promise, so we handle both cases.
        const startResult = pool.start();
        if (startResult && typeof startResult.then === 'function') {
            // Async start – wait for it to resolve before continuing.
            startResult.then(() => continueTest()).catch(err => done(err));
        } else {
            // Synchronous start – continue immediately.
            continueTest();
        }

        function continueTest() {
            // Record current entropy length (if any)
            const beforeEntropy = typeof pool._entropyLength === 'number'
                ? pool._entropyLength
                : typeof pool.entropyLength === 'number'
                    ? pool.entropyLength
                    : 0;

            // Add some deterministic entropy to the pool
            const testBuffer = node_forge.util.createBuffer('test');
            // The second argument is the estimated entropy bits; 0 is fine for this test
            pool.addEntropy(testBuffer, 0);

            // Verify that the entropy length increased
            const afterEntropy = typeof pool._entropyLength === 'number'
                ? pool._entropyLength
                : typeof pool.entropyLength === 'number'
                    ? pool.entropyLength
                    : 0;

            assert(
                afterEntropy > beforeEntropy,
                'Entropy length should increase after adding entropy'
            );

            done();
        }
    });
});