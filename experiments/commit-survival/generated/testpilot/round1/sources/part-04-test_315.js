let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[2].digest', function(done) {
    // Obtain the third entropy pool (index 2)
    const pool = node_forge.random.pools[2];
    assert(pool, 'Pool 2 should exist');

    // First digest
    const digest1 = pool.digest();
    // The digest should be a forge buffer with a getBytes method
    assert(digest1 && typeof digest1.getBytes === 'function',
      'Digest should be a forge ByteStringBuffer');
    const bytes1 = digest1.getBytes();
    // SHA‑256 produces a 32‑byte (256‑bit) output
    assert.strictEqual(bytes1.length, 32,
      'SHA-256 digest should be exactly 32 bytes');

    // Second digest without adding any new entropy
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();

    // The two digests must be identical because the pool state hasn't changed
    assert.strictEqual(bytes1, bytes2,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});