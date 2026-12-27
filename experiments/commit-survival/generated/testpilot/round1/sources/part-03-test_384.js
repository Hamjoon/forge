let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[19].digest', function(done) {
    // Verify that the pool exists
    const pool = forge.random.pools[19];
    assert(pool, 'Pool 19 should exist');

    // Helper to turn whatever `pool.digest()` returns into a binary string
    const toBinaryString = (value) => {
      // If it's already a string, just return it
      if (typeof value === 'string') {
        return value;
      }
      // forge's ByteStringBuffer (or similar) exposes a `getBytes` method
      if (value && typeof value.getBytes === 'function') {
        return value.getBytes();
      }
      // Fallback: try to coerce via `toString`
      return String(value);
    };

    // Compute the digest and normalise it to a binary string
    const rawDigest = pool.digest();
    const digest = toBinaryString(rawDigest);

    // The digest should now be a binary string
    assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

    // SHA‑1 produces a 20‑byte output; node-forge returns a binary string of length 20
    assert.strictEqual(digest.length, 20, 'Digest length should be 20 bytes');

    // Calling digest again without adding new entropy should give the same result
    const rawDigest2 = pool.digest();
    const digest2 = toBinaryString(rawDigest2);
    assert.strictEqual(digest, digest2, 'Digest should be deterministic without new entropy');

    done();
  });
});