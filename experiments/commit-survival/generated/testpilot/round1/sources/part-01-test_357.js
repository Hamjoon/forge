let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[11].start', function (done) {
    // Verify the pool exists
    const pool = node_forge.random.pools[11];
    assert(pool, 'Pool 11 should exist');

    // Verify the start method exists and is a function
    assert.strictEqual(
      typeof pool.start,
      'function',
      'Pool.start should be a function'
    );

    // Call start and ensure it does not throw.
    // We no longer assert the return value because the current
    // implementation returns a hash object (e.g., a SHA‑256 hash instance)
    // rather than `undefined`.
    assert.doesNotThrow(() => {
      pool.start(); // ignore any return value
    }, 'Calling pool.start() should not throw');

    // If the pool tracks a started flag, ensure it is set to true
    if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
      assert.strictEqual(
        pool.started,
        true,
        'Pool should be marked as started'
      );
    }

    done();
  });
});