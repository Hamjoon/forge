let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[4].start', function(done) {
        // Grab the 5th entropy pool (index 4)
        const pool = node_forge.random.pools[4];

        // Ensure the pool has not been started yet (internal flag should be falsy)
        // In node-forge the flag is `started`, not `_started`.
        assert.ok(!pool.started, 'Pool should not be started before calling start()');

        // Call start() – this should not throw and should set the internal started flag
        pool.start();

        // Verify that the internal flag is now true
        assert.strictEqual(pool.started, true, 'Pool should be marked as started after start()');

        // Calling start() again should be idempotent and not change the flag
        pool.start();
        assert.strictEqual(pool.started, true, 'Pool should remain started after a second start()');

        done();
    });
});