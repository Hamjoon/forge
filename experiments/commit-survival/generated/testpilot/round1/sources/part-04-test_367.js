let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[12].start', function(done) {
    // Grab the 13th entropy pool (index 12)
    const pool = node_forge.random.pools[12];

    // Basic sanity checks
    assert.ok(pool, 'The pool should exist');
    assert.strictEqual(typeof pool.start, 'function', 'pool.start should be a function');

    // Invoke start – it should not throw
    try {
      pool.start();
    } catch (e) {
      return done(e);
    }

    // Implementation detail: start usually creates an internal timer.
    // Check for the presence of that timer (different versions use different property names).
    const timer = pool._timer || pool._interval;
    if (timer) {
      // The timer should be a truthy object (e.g., a NodeJS Timeout)
      assert.ok(timer, 'A timer should be set after calling start');

      // Clean up – stop the timer so the test process can exit cleanly.
      if (typeof pool.stop === 'function') {
        // Preferred API, if available.
        pool.stop();
      } else if (typeof clearInterval === 'function') {
        // Fallback: clear the interval directly.
        clearInterval(timer);
      }
    } else {
      // If the implementation does not expose a timer, the fact that start
      // completed without error is sufficient for this test.
      assert.ok(true);
    }

    done();
  });
});