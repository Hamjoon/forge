let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[2].start', function(done) {
        try {
            // Grab the third entropy pool (index 2)
            const pool = node_forge.random.pools[2];
            // Ensure the pool object exists
            assert(pool, 'Entropy pool at index 2 should exist');

            // Start the pool
            pool.start();

            // After start, the internal flags should indicate it is running
            // Different versions of node-forge expose these internals as
            // _started and _timer (or timer). We check both possibilities.
            const startedFlag = pool._started !== undefined ? pool._started : pool.started;
            const timerHandle = pool._timer !== undefined ? pool._timer : pool.timer;

            assert.strictEqual(startedFlag, true, 'Pool should be marked as started');
            assert(timerHandle, 'Pool should have a timer handle after start');

            // Clean up: stop the pool so the test process can exit cleanly
            pool.stop();

            // After stop, the flags should be cleared
            const stoppedFlag = pool._started !== undefined ? pool._started : pool.started;
            const stoppedTimer = pool._timer !== undefined ? pool._timer : pool.timer;

            assert.strictEqual(stoppedFlag, false, 'Pool should be marked as stopped');
            assert.strictEqual(stoppedTimer, null, 'Pool timer should be cleared after stop');

            done();
        } catch (err) {
            done(err);
        }
    });
});