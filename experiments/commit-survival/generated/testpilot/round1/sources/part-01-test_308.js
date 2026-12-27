let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].digest', function(done) {
    // Grab the second entropy pool
    const pool = node_forge.random.pools[1];
    assert(pool, 'Expected pool at index 1 to exist');

    // First digest
    const digest1 = pool.digest();
    // The digest should be a forge ByteStringBuffer
    assert(digest1 && typeof digest1.bytes === 'function',
      'Digest should be a forge ByteStringBuffer');
    const bytes1 = digest1.bytes();
    // SHA‑256 produces 32‑byte output
    assert.strictEqual(bytes1.length, 32,
      'Digest length should be exactly 32 bytes');

    // Second digest without adding new entropy should be identical
    const digest2 = pool.digest();
    const bytes2 = digest2.bytes();
    assert.strictEqual(bytes2, bytes1,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});