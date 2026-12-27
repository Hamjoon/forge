let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[23].start', function (done) {
    // Grab the pool at index 23
    const pool = forge.random.pools[23];

    // Verify the pool exists
    assert(pool, 'Pool 23 should exist');

    // If the pool was already started from a previous run, clean it up first
    if (pool._timer) {
      clearInterval(pool._timer);
      pool._timer = null;
    }

    // Call the start method
    pool.start();

    // `pool.start()` schedules the timer asynchronously, so give the event loop a
    // chance to run before we assert that the timer was created.
    setTimeout(() => {
      // After start, the internal timer should be set
      assert(pool._timer, 'Timer should be set after start');

      // Clean up the timer so the test process can exit cleanly
      clearInterval(pool._timer);
      pool._timer = null;

      done();
    }, 10); // a short delay is enough for the timer to be created
  });
});