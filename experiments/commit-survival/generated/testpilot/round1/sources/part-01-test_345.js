let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[8].update', function (done) {
    // Create a fresh random instance – the singleton instance used by
    // `forge.random` does not expose its entropy counters.
    const rng = forge.random.createInstance();

    // Get the 9th entropy pool (index 8) from that instance
    const pool = rng.pools[8];
    // Verify the pool exists
    assert(pool, 'Pool 8 should exist');

    // Record the initial entropy (bits) of the pool
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Message to feed into the pool
    const msg = 'test entropy';
    // Update the pool with the message using UTF‑8 encoding
    // (passing a Buffer works reliably across Node versions)
    pool.update(Buffer.from(msg, 'utf8'));

    // After update, the pool's entropy should have increased
    const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Expected minimum increase: each byte contributes 8 bits of entropy
    const expectedIncrease = msg.length * 8;

    // Assert that entropy increased by at least the expected amount
    assert(
      afterEntropy >= initialEntropy + expectedIncrease,
      `Entropy should increase by at least ${expectedIncrease} bits (was ${initialEntropy}, now ${afterEntropy})`
    );

    done();
  });
});