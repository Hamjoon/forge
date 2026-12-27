let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[12].start', function (done) {
    // Ensure the pool exists
    const pool = node_forge.random.pools[12];
    assert(pool, 'Pool 12 should exist');

    // Call start() and verify it does not throw
    assert.doesNotThrow(() => {
      const result = pool.start();

      // start() returns the hash object itself (not undefined)
      // Verify we got a truthy object and that it looks like a hash API
      assert.ok(result, 'start() should return a truthy value');
      assert.strictEqual(
        typeof result.update,
        'function',
        'Returned object should have an update() method'
      );
    }, 'Calling start() should not throw');

    // After start, the pool should be ready for use.
    // node‑forge does not expose a public `_started` flag, so we verify
    // that we can call `update` without error.
    assert.doesNotThrow(() => {
      // Perform a minimal update to prove the pool is in a usable state.
      pool.update(new Uint8Array([0]));
    }, 'Pool should be ready for update after start');

    done();
  });
});