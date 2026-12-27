let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[13].start', function(done) {
        // Grab the 14th entropy pool (index 13)
        const pool = node_forge.random.pools[13];
        // Ensure the pool exists
        assert(pool, 'Entropy pool at index 13 should exist');

        // Start the pool – this begins periodic entropy collection
        pool.start();

        // Give the pool a short moment to collect some entropy
        setTimeout(() => {
            try {
                // The pool should have accumulated some entropy (>0)
                // Different versions expose entropy as a numeric property
                // If the property is missing, treat it as a failure
                assert(
                    typeof pool.entropy === 'number' && pool.entropy > 0,
                    'Pool entropy should be a positive number after start'
                );
                // Clean up: stop the pool to prevent background timers from keeping the process alive
                pool.stop();
                done();
            } catch (err) {
                // Ensure the pool is stopped even on failure
                if (typeof pool.stop === 'function') {
                    try { pool.stop(); } catch (_) {}
                }
                done(err);
            }
        }, 100); // 100 ms is enough for the internal timer to fire at least once
    });
});