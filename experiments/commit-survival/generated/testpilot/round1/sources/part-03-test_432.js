let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[29].start', function(done) {
    // Ensure the pool at index 29 exists
    const pool = node_forge.random.pools[29];
    assert(pool, 'Expected random pool at index 29 to exist');

    // The start method should not throw.  Its return value may be an object
    // (e.g., a hash context) rather than `undefined`, so we only verify that it
    // returns something usable.
    let result;
    try {
      result = pool.start();
    } catch (e) {
      assert.fail(`Calling start() threw an error: ${e}`);
    }

    // Verify that the returned value is either undefined or an object that
    // looks like a hash context (has `update` and `digest` methods).  This
    // makes the test robust across different Forge versions.
    if (result !== undefined) {
      assert.strictEqual(typeof result, 'object', 'start() should return an object when not undefined');
      // Basic sanity‑check for a hash‑like object
      if (typeof result.update === 'function') {
        assert.ok(typeof result.digest === 'function', 'Returned object should have a digest() method');
      }
    }

    // If the pool provides a way to check its running state, verify it.
    // Many implementations set an internal `_timer` or `started` flag.
    if ('started' in pool) {
      assert.strictEqual(pool.started, true, 'Pool should be marked as started');
    }
    if ('_timer' in pool) {
      assert.ok(pool._timer, 'Pool should have an active timer after start');
    }

    // Clean up: stop the pool if a stop method exists to avoid side‑effects.
    if (typeof pool.stop === 'function') {
      pool.stop();
    }

    done();
  });
});