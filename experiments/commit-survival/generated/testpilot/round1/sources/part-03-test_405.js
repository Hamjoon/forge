let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  // Helper to turn whatever `digest()` returns into a plain string
  function digestToString(digest) {
    // node-forge may return a raw string or a ByteBuffer‑like object
    if (typeof digest === 'string') {
      return digest;
    }
    // ByteBuffer objects expose a `bytes()` method that returns the raw string
    if (digest && typeof digest.bytes === 'function') {
      return digest.bytes();
    }
    // Fallback – just coerce to string (should never really happen)
    return String(digest);
  }

  it('test node-forge.random.pools[23].digest', function (done) {
    // Verify that the pool exists
    const pool = node_forge.random.pools[23];
    assert(pool, 'Pool 23 should exist');

    // Call digest and validate its type/content (after normalising to a string)
    const rawDigest1 = pool.digest();
    const digest1 = digestToString(rawDigest1);
    assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
    assert(digest1.length > 0, 'Digest should not be empty');

    // Call digest again to ensure it produces a different value (non‑deterministic)
    const rawDigest2 = pool.digest();
    const digest2 = digestToString(rawDigest2);
    assert.notStrictEqual(digest1, digest2, 'Subsequent digests should differ');

    done();
  });
});