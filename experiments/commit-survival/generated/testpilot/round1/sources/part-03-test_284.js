let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[1].start', function(done) {
        const pool = node_forge.random.pools[1];

        // Ensure the pool does not have a timer before start
        const beforeTimer = pool._timer;
        assert.strictEqual(beforeTimer, undefined, 'Timer should be undefined before start');

        // Call start()
        pool.start();

        // After start, the pool should have a timer (or a started flag)
        // Different versions of node-forge expose the timer differently;
        // we check for the presence of a timer or a started flag.
        const hasTimer = typeof pool._timer !== 'undefined' && pool._timer !== null;
        const hasStartedFlag = typeof pool.started !== 'undefined' && pool.started === true;
        assert.ok(hasTimer || hasStartedFlag, 'Pool should be started after calling start()');

        // Clean up: stop the pool to avoid leaving a running interval/timer
        if (typeof pool.stop === 'function') {
            pool.stop();
        } else if (hasTimer) {
            clearInterval(pool._timer);
        }

        done();
    });
});