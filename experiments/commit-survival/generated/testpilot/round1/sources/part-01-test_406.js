let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[20].update', function (done) {
    // Grab the 21st entropy pool (index 20)
    const pool = node_forge.random.pools[20];
    // Verify the pool object exists
    assert(pool, 'Entropy pool at index 20 should exist');

    // Record the current entropy (bits). If undefined, treat as 0.
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Message to feed into the pool
    const msg = 'hello world';
    // Expected entropy contributed by the message (bits)
    const expectedIncrease = msg.length * 8;

    // Update the pool with the message using UTF-8 encoding **and** tell the pool how many bits of entropy
    // are being added.  The third argument to `update` is the entropy estimate in bits.
    pool.update(msg, 'utf8', expectedIncrease);

    // After update, the pool should have increased its entropy count
    const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Assert that entropy increased by at least the expected amount
    assert(
      afterEntropy >= initialEntropy + expectedIncrease,
      `Entropy should increase by at least ${expectedIncrease} bits (was ${initialEntropy}, now ${afterEntropy})`
    );

    done();
  });
});