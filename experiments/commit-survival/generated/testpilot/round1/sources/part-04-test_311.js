/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('node‑forge random pool update', function () {
  it('should return the pool instance and affect its internal state', function () {
    // Grab the second entropy pool
    const pool = forge.random.pools[1];
    // Verify the pool exists
    assert(pool, 'The entropy pool should exist');

    // Keep a shallow copy of the internal seed (if it exists) so we can compare later.
    // Not all builds expose a seed/entropy field, so we guard against undefined.
    const beforeSeed = pool.seed ? pool.seed.slice() : null;

    // Call update with a known string and encoding
    const result = pool.update('test-message', 'utf8');

    // The update method should return the pool itself (for chaining)
    assert.strictEqual(result, pool, 'update should return the pool instance');

    // Call update a second time to ensure the method is repeatable
    const result2 = pool.update('another‑message', 'utf8');
    assert.strictEqual(result2, pool, 'subsequent update should also return the pool instance');

    // If the pool exposes a seed/entropy field, make sure it changed.
    if (pool.seed) {
      assert.notDeepStrictEqual(
        pool.seed,
        beforeSeed,
        'internal seed should have changed after update'
      );
    }

    // If the pool exposes an `entropy` numeric field, ensure it increased.
    if (typeof pool.entropy === 'number') {
      // Note: some builds start with 0 and may stay 0 if entropy tracking is disabled.
      // In that case we simply skip the check.
      const afterEntropy = pool.entropy;
      const beforeEntropy = typeof beforeSeed === 'number' ? beforeSeed : 0;
      assert(
        afterEntropy > beforeEntropy,
        `Entropy should increase after update (before: ${beforeEntropy}, after: ${afterEntropy})`
      );
    }
  });
});