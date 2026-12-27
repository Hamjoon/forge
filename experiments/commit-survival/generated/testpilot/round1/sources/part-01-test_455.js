let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[31].start', function(done) {
        // Verify the pool exists
        const pool = node_forge.random.pools[31];
        assert(pool, 'Pool 31 should exist');

        // The start method should exist and be callable without throwing
        assert.strictEqual(typeof pool.start, 'function', 'start should be a function');
        assert.doesNotThrow(() => pool.start(), 'Calling start should not throw');

        // After start, the pool should indicate it is running.
        // Different versions expose this flag under different names;
        // we check a few common internal properties.
        const startedFlag = pool._started || pool.started || pool.isRunning;
        assert(startedFlag, 'Pool should be marked as started after calling start');

        done();
    });
});