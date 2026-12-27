let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[27].update', function (done) {
    // Grab the specific entropy pool
    const pool = node_forge.random.pools[27];

    // Ensure the pool object has the expected shape
    assert.ok(pool, 'Pool 27 should exist');
    assert.strictEqual(typeof pool.update, 'function', 'Pool should have an update method');

    // Helper to read the current entropy count – the API changed between versions:
    // some versions expose a numeric `entropy` property, others expose a function.
    const getEntropy = () => {
      if (typeof pool.entropy === 'function') {
        return pool.entropy();               // e.g. forge 0.10.x
      }
      if (typeof pool.entropy === 'number') {
        return pool.entropy;                 // older releases
      }
      // Fallback – if the library no longer exposes entropy, treat it as 0.
      return 0;
    };

    // Verify that we can read a numeric entropy value
    const initialEntropy = getEntropy();
    assert.strictEqual(
      typeof initialEntropy,
      'number',
      'Entropy should be readable as a number'
    );

    // Update the pool with a known UTF‑8 string
    const testString = 'abcd'; // 4 characters -> 4 bytes -> 32 bits of entropy
    pool.update(testString, 'utf8');

    // Verify that entropy increased by the expected amount
    const afterUtf8 = getEntropy();
    assert.strictEqual(
      afterUtf8,
      initialEntropy + 32,
      `Entropy should increase by 32 bits after UTF‑8 update (got ${afterUtf8 - initialEntropy})`
    );

    // Update the pool with raw binary data (no encoding argument)
    const binaryData = '\x01\x02'; // 2 bytes -> 16 bits of entropy
    const beforeBinary = getEntropy();
    pool.update(binaryData); // encoding omitted

    // Verify that entropy increased by the expected amount again
    const afterBinary = getEntropy();
    assert.strictEqual(
      afterBinary,
      beforeBinary + 16,
      `Entropy should increase by 16 bits after binary update (got ${afterBinary - beforeBinary})`
    );

    done();
  });
});