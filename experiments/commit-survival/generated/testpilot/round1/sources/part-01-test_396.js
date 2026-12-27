let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[19].start', function (done) {
    // Grab the pool at index 19
    const pool = forge.random.pools[19];
    // Verify the pool exists
    assert(pool, 'Pool 19 should exist');

    // The pool itself does not expose a public `start` method.
    // Instead we need to start the *random* subsystem which in turn
    // starts all entropy pools (including pool 19).
    forge.random.start();

    // The timer is stored internally on the pool as `_timer`.
    // Some older versions used `timer`, so we check both.
    const timer = pool._timer || pool.timer;
    assert(timer, 'Pool should have a timer after start');

    // Clean‑up: stop the random subsystem which clears the timers.
    // If a dedicated `stop` method exists on the pool we use it,
    // otherwise we fall back to clearing the timer manually.
    if (typeof pool.stop === 'function') {
      pool.stop();
    } else if (timer && typeof timer.unref === 'function') {
      clearTimeout(timer);
    }

    // Also stop the global random subsystem to be safe.
    if (typeof forge.random.stop === 'function') {
      forge.random.stop();
    }

    done();
  });
});