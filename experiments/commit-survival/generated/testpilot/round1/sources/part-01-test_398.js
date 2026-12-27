let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[19].start', function (done) {
    // Grab the 20th entropy pool (index 19)
    const pool = node_forge.random.pools[19];

    // Verify the pool object exists
    assert(pool, 'Expected pool at index 19 to exist');

    // Invoke start – it should not throw
    pool.start();

    // Different versions of node‑forge expose the “started” state in different ways.
    // Newer versions set an internal timer (`_timer`) when the pool is started,
    // while older versions set a boolean flag (`_started` or `started`).
    const startedFlag = (typeof pool._started !== 'undefined')
      ? pool._started
      : pool.started;

    // If the flag is present, assert it is true.
    if (typeof startedFlag !== 'undefined') {
      assert.strictEqual(startedFlag, true, 'Pool should be marked as started');
    } else {
      // Otherwise fall back to checking that a timer was created.
      const hasTimer = typeof pool._timer !== 'undefined' && pool._timer !== null;
      assert.ok(hasTimer, 'Pool should have a timer after start');
    }

    // Clean up: stop the pool if a stop method is available to avoid lingering timers.
    if (typeof pool.stop === 'function') {
      pool.stop();
    }

    done();
  });
});