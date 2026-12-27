let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[26].update', function (done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[26];

    // Make sure the pool actually exists
    assert(pool, 'entropy pool should exist');

    // Store the initial entropy count (may be undefined for a fresh pool)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Update the pool with known data and encoding
    const result = pool.update('test‑message', 'utf8');

    // The update method should return the pool itself
    assert.strictEqual(result, pool, 'update should return the pool instance');

    // After the update, the entropy property should be a number
    assert.strictEqual(
      typeof pool.entropy,
      'number',
      'entropy should be a number after update'
    );

    // If the pool had room for more entropy, it should not have decreased
    if (initialEntropy !== undefined) {
      assert(
        pool.entropy >= initialEntropy,
        'entropy should not decrease after update'
      );
    }

    done();
  });
});