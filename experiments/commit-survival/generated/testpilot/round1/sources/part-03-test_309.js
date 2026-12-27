let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].start', function(done) {
        // Get the 6th entropy pool (index 5)
        const pool = node_forge.random.pools[5];
        // Verify the pool object exists
        assert(pool, 'Entropy pool should exist');

        // The pool should not be started initially (or be undefined)
        // We coerce to boolean for a clean check
        const initiallyStarted = !!pool.started;
        // It is acceptable if the implementation starts it automatically,
        // but we still want to ensure that after an explicit start it is true.
        // Call start() explicitly
        pool.start();

        // After start, the pool's `started` flag should be true
        assert.strictEqual(pool.started, true, 'Pool should be marked as started after start()');

        // Calling start() again should be idempotent and not throw
        pool.start();
        assert.strictEqual(pool.started, true, 'Pool should remain started after a second start()');

        // Clean up: stop the pool if a stop method exists to avoid side‑effects
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});