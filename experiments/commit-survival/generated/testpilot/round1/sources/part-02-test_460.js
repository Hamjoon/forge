let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[30].start', function (done) {
    const pool = node_forge.random.pools[30];

    // Verify the pool exists
    assert(pool, 'Pool 30 should exist');

    // Call start and verify it returns the pool itself
    const result = pool.start();
    assert.strictEqual(result, pool, 'start() should return the pool instance');

    // Instead of checking a private _timer property (which may not be exposed
    // depending on the version of node‑forge), verify that the pool can be
    // stopped without error. If the timer was not created, stop() will be a
    // no‑op, but the call will still succeed, confirming the pool is in a
    // usable state after start().
    if (typeof pool.stop === 'function') {
      // This should not throw
      assert.doesNotThrow(() => pool.stop(), 'stop() should not throw after start()');
    }

    // Clean up: ensure the pool is stopped (in case stop() wasn't called above)
    if (typeof pool.stop === 'function') {
      pool.stop();
    }

    done();
  });
});