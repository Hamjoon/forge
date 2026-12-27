let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[25].digest', function () {
    // Grab the specific pool
    const pool = forge.random.pools[25];

    // Add a few bytes of entropy so the pool is initialised.
    // (collect is not part of the public API, so we just add entropy directly.)
    pool.addEntropy(forge.util.createBuffer('test'), 0, 0);

    // Compute the digest
    const digest = pool.digest();

    // Verify that the result is a forge ByteStringBuffer
    assert.ok(
      digest && typeof digest.getBytes === 'function',
      'digest should be a forge.util.ByteStringBuffer'
    );

    // Verify the digest length is exactly 32 bytes (256 bits for SHA‑256)
    const bytes = digest.getBytes();
    assert.strictEqual(
      bytes.length,
      32,
      `digest length should be 32 bytes, got ${bytes.length}`
    );

    // Calling digest again without adding more entropy should yield the same result
    const digest2 = pool.digest();
    assert.strictEqual(
      digest2.getBytes(),
      bytes,
      'subsequent digest calls should be deterministic when no new data is added'
    );
  });
});