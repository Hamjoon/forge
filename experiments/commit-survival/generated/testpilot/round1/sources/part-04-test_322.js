let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[4].start', function (done) {
    // Grab the 5th entropy pool (index 4)
    const pool = node_forge.random.pools[4];

    // Ensure the pool exists
    assert(pool, 'Entropy pool at index 4 should exist');

    // Call start() – it should initialise an internal timer
    pool.start();

    // The timer is set asynchronously (via setTimeout), so give the event loop a
    // chance to run before we assert its existence.
    setTimeout(() => {
      // The pool should now have a non‑null internal timer property.
      // In node‑forge the timer is stored as `_timer`.
      assert(pool._timer, 'Pool should have a timer after start()');

      // Clean up: clear the timer so the test process can exit cleanly.
      clearTimeout(pool._timer);
      pool._timer = null;

      done();
    }, 0); // a single tick is enough
  });
});