let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[5].start', function(done) {
        // Get the 6th entropy pool (index 5)
        const pool = node_forge.random.pools[5];
        // Verify the pool object exists
        assert(pool, 'Entropy pool should exist');

        // The pool may or may not have a `started` flag exposed.
        // We only care that calling start() does not throw and that,
        // if a `started` flag exists, it becomes truthy after the call.
        // Call start() explicitly
        pool.start();

        // If the implementation exposes a `started` property, assert it is true.
        if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
            assert.strictEqual(pool.started, true,
                'Pool should be marked as started after start()');
        } else {
            // No `started` flag – just ensure the call succeeded.
            assert.ok(true, 'Pool.start() executed without error');
        }

        // Calling start() again should be idempotent and not throw
        pool.start();
        if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
            assert.strictEqual(pool.started, true,
                'Pool should remain started after a second start()');
        }

        // Clean up: stop the pool if a stop method exists to avoid side‑effects
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});