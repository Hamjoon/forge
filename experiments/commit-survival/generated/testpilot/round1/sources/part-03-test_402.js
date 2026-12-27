/* eslint-env mocha */
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[23].digest', function () {
    // Grab the specific pool that we want to test.
    const pool = forge.random.pools[23];

    // -----------------------------------------------------------------------
    // Reset the pool to a known empty state.
    // -----------------------------------------------------------------------
    // The pool object does not expose a public `clear` method, but we can
    // manually reset the fields that are used to accumulate entropy.
    // This is safe for a test environment because the pool is internal to
    // `node-forge` and we restore it to a clean state before exercising it.
    pool.entropy = 0;                     // amount of entropy (in bits)
    pool.seed = forge.util.createBuffer(); // the accumulated seed bytes
    pool.seedLength = 0;                  // length of the seed buffer

    // -----------------------------------------------------------------------
    // Add deterministic entropy.
    // -----------------------------------------------------------------------
    // `forge.random.addEntropy` is the public API for feeding entropy into
    // the internal pools.  It will distribute the supplied bytes across the
    // pools (including the one we are testing) and update the pool’s internal
    // state.
    const testData = 'unit-test-entropy';
    forge.random.addEntropy(testData, testData.length * 8); // bits of entropy

    // -----------------------------------------------------------------------
    // First digest – should be a 32‑byte SHA‑256 hash.
    // -----------------------------------------------------------------------
    const firstDigest = pool.digest();
    assert.strictEqual(
      firstDigest.length(),
      32,
      'Digest length should be 32 bytes'
    );

    // -----------------------------------------------------------------------
    // Second digest without adding more entropy – should be identical.
    // -----------------------------------------------------------------------
    const secondDigest = pool.digest();
    assert.strictEqual(
      secondDigest.length(),
      32,
      'Digest length should still be 32 bytes'
    );
    assert.strictEqual(
      firstDigest.getBytes(),
      secondDigest.getBytes(),
      'Digest should be deterministic when no new entropy is added'
    );

    // -----------------------------------------------------------------------
    // Verify that the digest matches a direct SHA‑256 of the added data.
    // -----------------------------------------------------------------------
    const expected = forge.sha256.create().update(testData).digest().getBytes();
    assert.strictEqual(
      firstDigest.getBytes(),
      expected,
      'Digest should equal SHA‑256 of the supplied entropy'
    );
  });
});