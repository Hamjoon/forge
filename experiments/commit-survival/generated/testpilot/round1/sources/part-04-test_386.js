let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[16].start', function(done) {
    // Verify the pool exists and has a start method
    const pool = node_forge.random.pools[16];
    assert(pool, 'Pool 16 should exist');
    assert.equal(typeof pool.start, 'function', 'Pool start should be a function');

    // Call start and ensure it does not throw
    let result;
    try {
      result = pool.start();
    } catch (e) {
      assert.fail('Calling start threw an error: ' + e);
    }

    // The start method returns a hash object (e.g., SHA‑256). Verify its shape.
    assert.ok(result && typeof result === 'object', 'start should return a hash object');
    // Basic sanity checks for the returned hash object
    assert.equal(result.algorithm, 'sha256', 'Hash algorithm should be sha256');
    assert.equal(typeof result.update, 'function', 'Hash object should have an update method');
    assert.equal(typeof result.digest, 'function', 'Hash object should have a digest method');

    // If the pool tracks a started flag, verify it is set
    if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
      assert.strictEqual(pool.started, true, 'Pool should be marked as started');
    }

    done();
  });
});