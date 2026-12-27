let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.collect', function(done) {
    // Create a fresh random instance – this gives us a clean, isolated context.
    const rand = forge.random.createInstance();

    // The internal context is exposed on the instance as `_ctx`.
    const ctx = rand._ctx;
    if (!ctx || !Array.isArray(ctx.pools) || typeof ctx.pool !== 'number') {
      return done(new Error('Unable to access node-forge random internal context'));
    }

    // Preserve original state so we can restore it after the test.
    const originalPool = ctx.pool;
    const originalUpdate = ctx.pools[0].update;

    // Set a known starting pool index.
    ctx.pool = 0;

    // Counter to verify that the update method of pool 0 is called exactly once.
    let updateCallCount = 0;
    ctx.pools[0].update = function(data) {
      updateCallCount++;
      // Call the original update to keep internal state consistent.
      return originalUpdate.call(this, data);
    };

    // The test data – 4 bytes, which will be distributed to pools 0‑3.
    const testBytes = 'ABCD'; // length = 4

    // Invoke the collect function on our instance.
    rand.collect(testBytes);

    // After collecting 4 bytes starting from pool 0:
    // - pool index should have advanced to 4 (mod 32)
    // - pool 0's update should have been called exactly once
    try {
      assert.strictEqual(
        ctx.pool,
        4,
        'Pool index should advance by the number of bytes collected modulo 32'
      );
      assert.strictEqual(
        updateCallCount,
        1,
        'Pool 0 update should be called once for the first byte'
      );
      done();
    } catch (e) {
      done(e);
    } finally {
      // Restore original state.
      ctx.pool = originalPool;
      ctx.pools[0].update = originalUpdate;
    }
  });
});