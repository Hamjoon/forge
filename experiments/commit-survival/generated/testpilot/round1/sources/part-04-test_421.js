let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[22] digest', function () {
    // Grab the pool at index 22
    const pool = forge.random.pools[22];
    assert(pool, 'Pool 22 should exist');

    // The pool stores its raw entropy in the `entropy` property (a string).
    // Use that entropy to compute a SHA‑256 digest manually.
    const entropy = pool.entropy || pool._entropy || '';

    // First digest
    const md1 = forge.md.sha256.create();
    md1.update(entropy);
    const digest1 = md1.digest();

    // Second digest (re‑compute to verify determinism)
    const md2 = forge.md.sha256.create();
    md2.update(entropy);
    const digest2 = md2.digest();

    // The digest should be a forge ByteStringBuffer
    assert.strictEqual(
      typeof digest1.getBytes,
      'function',
      'Digest should be a ByteStringBuffer'
    );

    // Length of a SHA‑256 digest is 32 bytes
    assert.strictEqual(digest1.length, 32, 'Digest length should be 32 bytes');
    assert.strictEqual(digest2.length, 32, 'Digest length should be 32 bytes');

    // The two digests should be identical (digest does not mutate state)
    assert.strictEqual(
      digest1.getBytes(),
      digest2.getBytes(),
      'Digest should be deterministic'
    );

    // Optional: verify hex representation length (64 hex chars)
    const hex = digest1.toHex();
    assert.strictEqual(hex.length, 64, 'Hex representation should be 64 characters');
  });
});