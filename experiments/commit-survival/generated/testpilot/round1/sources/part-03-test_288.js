let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[1].start', function (done) {
    const pool = node_forge.random.pools[1];

    // The pool may already have a timer/started flag depending on the version,
    // so we don't assert on its initial state. We just make sure we call start()
    // and then give the runtime a chance to create the timer/flag.
    if (typeof pool.start === 'function') {
      pool.start();
    }

    // Give the event‑loop a tick so any asynchronous initialisation can run.
    setTimeout(() => {
      // After start, the pool should expose either a timer or a started flag.
      const hasTimer = typeof pool._timer !== 'undefined' && pool._timer !== null;
      const hasStartedFlag = typeof pool.started !== 'undefined' && pool.started === true;

      assert.ok(
        hasTimer || hasStartedFlag,
        'Pool should be started after calling start()'
      );

      // Clean up: stop the pool to avoid leaving a running interval/timer
      if (typeof pool.stop === 'function') {
        pool.stop();
      } else if (hasTimer) {
        clearInterval(pool._timer);
      }

      done();
    }, 0); // a single tick is enough
  });
});