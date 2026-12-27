let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[25].start', function (done) {
    const pool = node_forge.random.pools[25];

    // Verify the pool exists
    assert(pool, 'Pool 25 should exist');

    // Start the pool – this should not throw and should create an internal timer
    pool.start();

    // The timer is created asynchronously, so give the event‑loop a chance to set it.
    // A short timeout (e.g., 10 ms) is enough for the internal implementation.
    setTimeout(() => {
      // After start, the internal timer should be set (truthy)
      assert(pool._timer, 'Pool should have a timer after start');

      // Clean up: stop the pool to clear the timer
      pool.stop();

      // After stop, the internal timer should be cleared
      assert(!pool._timer, 'Pool timer should be cleared after stop');

      done();
    }, 10);
  });
});