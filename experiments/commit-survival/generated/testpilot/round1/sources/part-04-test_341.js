let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[8].start', function(done) {
        const pool = node_forge.random.pools[8];
        // Verify the pool exists
        assert(pool, 'Pool 8 should exist');

        // start() should not throw an exception
        assert.doesNotThrow(() => pool.start(), 'Calling start() should not throw');

        // After start, the pool should have an internal timer (implementation detail)
        // In node-forge this is stored as _timer; we check that it is truthy.
        assert(pool._timer, 'Pool should have a timer after start');

        // Clean up: stop the pool to clear the interval and avoid side‑effects
        pool.stop();

        done();
    });
});