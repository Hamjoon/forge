let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[29].start', function(done) {
        // Ensure the pool at index 29 exists
        const pool = node_forge.random.pools[29];
        assert(pool, 'Expected random pool at index 29 to exist');

        // The start method should not throw and should return undefined
        let result;
        try {
            result = pool.start();
        } catch (e) {
            assert.fail(`Calling start() threw an error: ${e}`);
        }
        assert.strictEqual(result, undefined, 'start() should return undefined');

        // If the pool provides a way to check its running state, verify it.
        // Many implementations set an internal `_timer` or `started` flag.
        // We'll check for common internal properties without failing if they don't exist.
        if ('started' in pool) {
            assert.strictEqual(pool.started, true, 'Pool should be marked as started');
        }
        if ('_timer' in pool) {
            assert.ok(pool._timer, 'Pool should have an active timer after start');
        }

        // Clean up: stop the pool if a stop method exists to avoid side‑effects.
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});