let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[7].start', function (done) {
    // Grab the 8th entropy pool (index 7)
    const pool = node_forge.random.pools[7];

    // Verify the pool object exists
    assert(pool, 'Expected pool at index 7 to exist');

    // The start method should not throw an exception
    assert.doesNotThrow(() => {
      pool.start();
    }, 'Calling start() should not throw');

    // The timer is set asynchronously inside `start()`.  Give the event loop a
    // tick so the timer can be created before we assert on it.
    setImmediate(() => {
      // Different versions of node‑forge may expose the timer under different
      // property names (`_timer` or `timer`).  Check both.
      const timer = pool._timer || pool.timer;

      // The timer should be truthy (i.e., a timeout handle) after start().
      assert(timer, 'Pool should have a timer after start()');

      // Clean up: stop the timer if the pool provides a stop method,
      // otherwise clear the timeout manually to avoid side‑effects in other tests.
      if (typeof pool.stop === 'function') {
        pool.stop();
      } else if (timer) {
        clearTimeout(timer);
      }

      done();
    });
  });
});