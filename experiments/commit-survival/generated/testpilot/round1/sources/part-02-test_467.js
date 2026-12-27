let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[31].update', function () {
    // Get the specific entropy pool
    const pool = forge.random.pools[31];
    // Basic sanity checks
    assert.ok(pool, 'Pool should exist');
    assert.strictEqual(
      typeof pool.update,
      'function',
      'Pool should have an update method'
    );

    // Record entropy before the update (if the pool exposes an `entropy` property)
    const before = typeof pool.entropy === 'number' ? pool.entropy : null;

    // Perform the update with a known message and encoding
    pool.update('test-message', 'utf8');

    // Record entropy after the update (if the pool exposes an `entropy` property)
    const after = typeof pool.entropy === 'number' ? pool.entropy : null;

    // If the pool exposes an entropy count, ensure it changed.
    // Otherwise just verify that `update` runs without throwing.
    if (before !== null && after !== null) {
      assert.notStrictEqual(
        after,
        before,
        'Entropy should change after calling update'
      );
    } else {
      // No public entropy metric – the fact we reached here means `update` succeeded.
      assert.ok(true);
    }
  });
});