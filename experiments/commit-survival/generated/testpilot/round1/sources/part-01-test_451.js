let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[29].digest', function(done) {
    // Grab the 30th pool (index 29). The pool should always exist in node-forge.
    const pool = node_forge.random.pools[29];
    assert(pool, 'Expected pool at index 29 to exist');

    // Compute the digest once.
    const digest1 = pool.digest();
    // The digest should be a forge ByteStringBuffer (has getBytes / bytes methods).
    assert(digest1 && typeof digest1.getBytes === 'function',
      'Digest should be a forge.util.ByteStringBuffer');

    // The SHA‑256 digest length must be exactly 32 bytes.
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'Digest length should be 32 bytes (256 bits)');

    // Compute the digest a second time without adding any new entropy.
    // The result should be identical because the internal state hasn't changed.
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.strictEqual(bytes2, bytes1,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});