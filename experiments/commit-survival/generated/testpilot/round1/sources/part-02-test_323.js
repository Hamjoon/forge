let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[2].start', function (done) {
    try {
      // Grab the third entropy pool (index 2)
      const pool = node_forge.random.pools[2];
      // Ensure the pool object exists
      assert(pool, 'Entropy pool at index 2 should exist');

      // Start the pool
      pool.start();

      // After start, the internal flags should indicate it is running.
      // Different versions of node‑forge expose these internals as
      // _started / started and _timer / timer.
      const startedFlag = pool._started !== undefined ? pool._started : pool.started;
      const timerHandle = pool._timer !== undefined ? pool._timer : pool.timer;

      // Some versions do not expose a started flag – only the timer.
      // If the flag exists, it should be true; otherwise we just verify the timer.
      if (startedFlag !== undefined) {
        assert.strictEqual(startedFlag, true, 'Pool should be marked as started');
      }
      assert(timerHandle, 'Pool should have a timer handle after start');

      // Clean up: stop the pool so the test process can exit cleanly
      pool.stop();

      // After stop, the flags should be cleared (if they exist)
      const stoppedFlag = pool._started !== undefined ? pool._started : pool.started;
      const stoppedTimer = pool._timer !== undefined ? pool._timer : pool.timer;

      if (stoppedFlag !== undefined) {
        assert.strictEqual(stoppedFlag, false, 'Pool should be marked as stopped');
      }
      // The timer may be null or undefined after stopping – both are acceptable.
      assert(
        stoppedTimer === null || stoppedTimer === undefined,
        'Pool timer should be cleared after stop'
      );

      done();
    } catch (err) {
      done(err);
    }
  });
});