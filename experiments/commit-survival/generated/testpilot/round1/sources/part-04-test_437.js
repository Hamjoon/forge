let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[25].update', function (done) {
    // Grab the 26th entropy pool (index 25)
    const pool = forge.random.pools[25];
    assert(pool, 'Pool 25 should exist');

    // Helper to read the current entropy value – it may be a number or a getter function
    const getEntropy = () => {
      if (typeof pool.entropy === 'function') {
        // Newer versions expose entropy via a function
        return Number(pool.entropy());
      }
      // Older versions expose it as a plain number
      return typeof pool.entropy === 'number' ? pool.entropy : 0;
    };

    // Record initial entropy (if undefined, treat as 0)
    const initialEntropy = getEntropy();

    // Update the pool with a UTF‑8 string
    pool.update('hello world', 'utf8');

    // Verify that entropy increased
    const afterUtf8Entropy = getEntropy();
    assert(
      afterUtf8Entropy > initialEntropy,
      `Entropy should increase after UTF‑8 update (was ${initialEntropy}, now ${afterUtf8Entropy})`
    );

    // Record entropy before a raw binary update
    const beforeRawEntropy = getEntropy();

    // Update the pool with raw binary data
    pool.update('\x00\xff', 'raw');

    // Verify that entropy increased again
    const afterRawEntropy = getEntropy();
    assert(
      afterRawEntropy > beforeRawEntropy,
      `Entropy should increase after raw update (was ${beforeRawEntropy}, now ${afterRawEntropy})`
    );

    done();
  });
});