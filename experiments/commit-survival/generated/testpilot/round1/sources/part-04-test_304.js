let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[0].start', function (done) {
    // Grab the first random pool
    const pool = node_forge.random.pools[0];
    assert(pool, 'Random pool should exist');

    // Verify that the pool has a start method
    assert.strictEqual(
      typeof pool.start,
      'function',
      'Pool should expose a start method'
    );

    // Call start – in many environments (e.g., Node) this is a no‑op,
    // but it should not throw and should leave the pool usable.
    try {
      pool.start();
    } catch (e) {
      assert.fail(`Calling pool.start() threw an error: ${e}`);
    }

    // Give the event loop a chance to process any async work that start
    // might have scheduled (e.g., timers). This is just a safety net;
    // we don't assert any particular state because the implementation
    // may not expose a running flag in Node.
    setImmediate(() => {
      // Clean up: stop the pool if a stop method exists
      if (typeof pool.stop === 'function') {
        try {
          pool.stop();
        } catch (e) {
          // Swallow errors from stop – it's optional and may be a no‑op.
        }
      }
      done();
    });
  });
});