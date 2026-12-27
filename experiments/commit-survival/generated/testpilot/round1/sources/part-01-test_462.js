let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].start', function(done) {
    // Grab the specific entropy pool (index 31)
    const pool = node_forge.random.pools[31];

    // Ensure the pool object exists
    assert.ok(pool, 'Entropy pool at index 31 should exist');

    // Remember whether the pool was already started (some versions start pools
    // automatically on module load).
    const wasStartedBefore = !!pool._timer || !!pool.started;

    // Call start() – it should not throw
    try {
      pool.start();
    } catch (e) {
      return done(e);
    }

    // After start, the pool should indicate it is running.  Different versions
    // expose this state differently, so we accept any of the following:
    //   * a non‑null `_timer` property (Node.js `Timeout` object)
    //   * a `started` flag set to true
    //   * the pool was already started before we called `start()`
    const hasTimer = typeof pool._timer !== 'undefined' && pool._timer !== null;
    const hasStartedFlag = typeof pool.started !== 'undefined' && pool.started === true;

    assert.ok(
      hasTimer || hasStartedFlag || wasStartedBefore,
      'Pool should indicate it has been started (timer, started flag, or already started)'
    );

    // Clean up: stop the pool to clear any interval timers so the test process can exit.
    if (typeof pool.stop === 'function') {
      pool.stop();
    } else if (hasTimer) {
      clearInterval(pool._timer);
    }

    done();
  });
});