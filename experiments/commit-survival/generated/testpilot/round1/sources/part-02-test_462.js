let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[30].start', function(done) {
        // Grab the 31st entropy pool (index 30)
        const pool = node_forge.random.pools[30];

        // Verify the pool object exists
        assert.ok(pool, 'The entropy pool should exist');

        // Before calling start(), the pool should not be marked as started.
        // node‑forge uses the internal `_started` flag (not `started`).
        assert.strictEqual(!!pool._started, false, 'Pool should not be started initially');

        // Call start() – this should not throw and should set the internal flag.
        pool.start();

        // After start(), the pool's internal `_started` flag should be true.
        assert.strictEqual(!!pool._started, true, 'Pool should be started after start()');

        // Clean up: stop the pool if a stop method is available
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});