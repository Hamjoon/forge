let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[6].start', function (done) {
    // Grab the 7th pool (index 6)
    const pool = node_forge.random.pools[6];

    // Verify that the pool object and its start method exist
    assert.ok(pool, 'Pool should exist');
    assert.strictEqual(typeof pool.start, 'function', 'Pool should have a start method');

    // Calling start should not throw an exception
    assert.doesNotThrow(() => {
      pool.start();
    }, 'Calling start() should not throw');

    // After start, the pool should indicate it is running.
    // Different versions of node‑forge expose this state differently:
    //   * newer versions use a `running` boolean flag
    //   * older versions set an internal `_timer` property
    // We accept either as a sign that the pool is active.
    const isRunning =
      typeof pool.running !== 'undefined' ? pool.running : !!pool._timer;

    assert.ok(isRunning, 'Pool should be marked as running after start');

    // Clean up: stop the pool so it doesn't keep background timers running
    if (typeof pool.stop === 'function') {
      pool.stop();
    } else if (pool._timer) {
      // Fallback for very old implementations
      clearTimeout(pool._timer);
      pool._timer = null;
    }

    done();
  });
});