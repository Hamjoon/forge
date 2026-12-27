let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[20].update', function (done) {
    // Grab the specific pool we want to test
    const pool = node_forge.random.pools[20];

    // Preserve original state so the test does not affect other tests
    const originalEntropy = pool.entropy; // may be undefined
    const originalSeed = pool.seed;

    // Define a test message and its expected entropy contribution
    const testMsg = 'abcd'; // 4 characters
    const expectedEntropyIncrease = testMsg.length * 8; // 32 bits

    // Perform the update using UTF-8 encoding
    pool.update(testMsg, 'utf8');

    // node‑forge treats an undefined entropy as 0, so normalise it for the check
    const baseEntropy = typeof originalEntropy === 'number' ? originalEntropy : 0;
    const expectedEntropy = baseEntropy + expectedEntropyIncrease;

    // Verify that the entropy has increased by the expected amount
    assert.strictEqual(
      pool.entropy,
      expectedEntropy,
      'Entropy should increase by the number of bits in the input message'
    );

    // Verify that the seed now contains the UTF‑8 encoded bytes of the message.
    // node-forge stores the seed as a binary string; we can check the tail.
    const expectedTail = node_forge.util.encodeUtf8(testMsg);
    assert.ok(
      pool.seed.endsWith(expectedTail),
      'Seed should end with the UTF‑8 encoded message'
    );

    // Clean up: restore the original state of the pool
    pool.entropy = originalEntropy;
    pool.seed = originalSeed;

    done();
  });
});