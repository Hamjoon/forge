let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[17].start', function (done) {
    const pool = node_forge.random.pools[17];

    // pool should exist
    assert.ok(pool, 'Pool 17 should exist');

    // start should be a function
    assert.strictEqual(
      typeof pool.start,
      'function',
      'start should be a function'
    );

    // Clean any previous timer to make the test deterministic
    if (pool._timer) {
      clearInterval(pool._timer);
      pool._timer = null;
    }
    if (pool.timer) {
      clearInterval(pool.timer);
      pool.timer = null;
    }

    // Invoke start()
    pool.start();

    // Give the event‑loop a chance to create the timer (some
    // implementations set the timer asynchronously).
    setTimeout(() => {
      // After start, a timer should be present (implementation detail)
      const hasTimer = !!(pool._timer || pool.timer);
      assert.ok(hasTimer, 'Pool should have a timer after start');

      // Clean up the timer so it doesn't affect other tests or the process
      if (pool._timer) {
        clearInterval(pool._timer);
        pool._timer = null;
      }
      if (pool.timer) {
        clearInterval(pool.timer);
        pool.timer = null;
      }

      done();
    }, 0);
  });
});