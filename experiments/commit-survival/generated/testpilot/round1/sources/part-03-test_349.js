let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    // Give the test itself a comfortable timeout (default is 2 s, but we keep it explicit)
    this.timeout(5000);

    it('test node-forge.random.pools[13].start', function (done) {
        // Grab the 14th entropy pool (index 13)
        const pool = node_forge.random.pools[13];

        // Ensure the pool exists
        assert(pool, 'Entropy pool at index 13 should exist');

        // Start the pool – this begins periodic entropy collection
        pool.start();

        // Force a collection immediately so we don't rely on the timer firing
        if (typeof pool.collectEntropy === 'function') {
            pool.collectEntropy();
        }

        // Give the pool a short moment to collect some entropy via the timer as well
        setTimeout(() => {
            try {
                // The pool should have accumulated some entropy (>0)
                // Different versions expose entropy as a numeric property.
                // If the property is missing or still zero, treat it as a failure.
                assert(
                    typeof pool.entropy === 'number' && pool.entropy > 0,
                    'Pool entropy should be a positive number after start'
                );

                // Clean up: stop the pool to prevent background timers from keeping the process alive
                if (typeof pool.stop === 'function') {
                    pool.stop();
                }
                done();
            } catch (err) {
                // Ensure the pool is stopped even on failure
                if (typeof pool.stop === 'function') {
                    try { pool.stop(); } catch (_) { }
                }
                done(err);
            }
        }, 200); // 200 ms gives the internal timer a chance to fire at least once
    });
});