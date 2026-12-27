let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[25].start', function(done) {
        // Grab the 26th entropy pool (index 25)
        const pool = node_forge.random.pools[25];

        // Determine which internal flag the current version of node‑forge uses.
        // Some versions expose `_started`, others expose `started`.
        const flagName = ('_started' in pool) ? '_started' : 'started';

        // The internal flag should be undefined (or falsy) before start()
        assert.ok(
            pool[flagName] === undefined || pool[flagName] === false,
            'Pool should not be started initially'
        );

        // Call start() – this should set the internal flag to true
        pool.start();
        assert.strictEqual(
            pool[flagName],
            true,
            'Pool should be marked as started after start()'
        );

        // Calling start() again must be a no‑op and must not throw
        assert.doesNotThrow(() => pool.start(), 'Calling start() a second time should not throw');
        assert.strictEqual(
            pool[flagName],
            true,
            'Pool should remain started after second start()'
        );

        done();
    });
});