// test/node_forge_entropy.test.js
const mocha = require('mocha');
const { describe, it } = mocha;
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge entropy pool updates', function () {
  it('should increase the pool entropy after a UTF‑8 update', function () {
    // Grab the 24th entropy pool (node‑forge creates 32 pools by default)
    const pool = forge.random.pools[24];
    assert(pool, 'Pool 24 should exist');

    // Ensure the pool starts with a numeric entropy value (or initialise it)
    if (typeof pool.entropy !== 'number') {
      pool.entropy = 0;
    }
    const initialEntropy = pool.entropy;

    // Update the pool with a UTF‑8 string
    pool.update('hello world', 'utf8');

    // Verify that entropy increased
    const afterEntropy = pool.entropy;
    assert(
      typeof afterEntropy === 'number' && afterEntropy > initialEntropy,
      `Entropy should increase after UTF‑8 update (was ${initialEntropy}, now ${afterEntropy})`
    );
  });

  