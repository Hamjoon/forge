let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[30].start', function(done) {
        const pool = node_forge.random.pools[30];
        // Verify the pool exists
        assert(pool, 'Pool 30 should exist');

        // Call start and verify it returns the pool itself
        const result = pool.start();
        assert.strictEqual(result, pool, 'start() should return the pool instance');

        // After start, the pool should have an internal timer set
        // The internal timer is stored in a private property (e.g., _timer)
        // We check that it is truthy, indicating the timer was created.
        assert(pool._timer, 'Pool should have a timer after start()');

        // Clean up: stop the pool to prevent the interval from keeping the process alive
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});