let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[25].start', function(done) {
        // Grab the 26th entropy pool (index 25)
        const pool = node_forge.random.pools[25];

        // The internal flag `_started` should be undefined before start()
        assert.strictEqual(pool._started, undefined, 'Pool should not be started initially');

        // Call start() – this should set the internal flag to true
        pool.start();
        assert.strictEqual(pool._started, true, 'Pool should be marked as started after start()');

        // Calling start() again must be a no‑op and must not throw
        assert.doesNotThrow(() => pool.start(), 'Calling start() a second time should not throw');
        assert.strictEqual(pool._started, true, 'Pool should remain started after second start()');

        done();
    });
});