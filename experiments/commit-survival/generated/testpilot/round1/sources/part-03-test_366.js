let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[17].start', function(done) {
        const pool = node_forge.random.pools[17];

        // The collector should be falsy before start
        assert.ok(!pool.collector, 'collector should be falsy before start');

        // Start the entropy collection for this pool
        pool.start();

        // After start, the collector should be truthy (e.g., an interval ID)
        assert.ok(pool.collector, 'collector should be set after start');

        // Clean up: stop the pool to clear any timers/intervals
        if (typeof pool.stop === 'function') {
            pool.stop();
        }

        done();
    });
});