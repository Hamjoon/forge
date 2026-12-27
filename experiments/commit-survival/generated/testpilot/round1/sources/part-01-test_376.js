let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[15].start', function(done) {
    // Grab the 16th entropy pool (index 15)
    const pool = node_forge.random.pools[15];
    // The pool should exist
    assert(pool, 'Pool 15 should exist');

    // Record the started flag before invoking start()
    const wasStartedBefore = !!pool.started;

    // Call start() – it should return the pool itself
    const ret = pool.start();
    assert.strictEqual(ret, pool, 'start() should return the pool instance');

    // start() may set the flag asynchronously, so give the event‑loop a chance
    // to run the internal timer that flips `started` to true.
    setImmediate(() => {
      // After start(), the pool should be marked as started
      assert(pool.started, 'Pool should be marked as started after start()');

      // If the pool was already started, the flag should still be true
      if (wasStartedBefore) {
        assert(pool.started, 'Pool remains started if it was already started');
      }

      // Clean up: stop the pool to prevent background timers from keeping the process alive
      if (typeof pool.stop === 'function') {
        pool.stop();
      }

      done();
    });
  });
});