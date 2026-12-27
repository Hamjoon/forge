let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[4].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[4];
        assert(pool, 'Pool 4 should exist');

        // Calling start() should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() should not throw');

        // After start(), the pool should have an internal timer (implementation detail)
        // Different versions may expose it as `_timer` or `timer`; we check for either.
        const hasTimer = typeof pool._timer !== 'undefined' || typeof pool.timer !== 'undefined';
        assert.ok(hasTimer, 'Pool should have a timer after start()');

        // Clean up: stop the pool to prevent the timer from keeping the process alive
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});