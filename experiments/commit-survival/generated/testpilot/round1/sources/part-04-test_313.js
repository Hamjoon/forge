let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[1].update', function (done) {
    // Grab the second entropy pool (index 1)
    const pool = node_forge.random.pools[1];
    // Ensure the pool object exists
    assert(pool, 'Entropy pool should exist');

    // Record the initial entropy (in bits)
    const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // Define a test message and its encoding
    const msg = 'forge-test-message';
    const encoding = 'utf8';

    // Update the pool with the test message
    pool.update(msg, encoding);

    // Expected increase (bits) – each byte adds 8 bits of entropy
    const expectedIncrease = msg.length * 8;

    // Read the new entropy value
    const newEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;

    // The pool may cap or round the entropy value, so we only require that it
    // has increased by *at least* the expected amount.
    assert.ok(
      newEntropy >= initialEntropy + expectedIncrease,
      `Entropy should have increased by at least ${expectedIncrease} bits (was ${initialEntropy}, now ${newEntropy})`
    );

    done();
  });
});