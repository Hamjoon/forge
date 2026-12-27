let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[24].digest', function(done) {
    // Grab the 24th entropy pool (the default SHA‑256 pool)
    const pool = node_forge.random.pools[24];
    assert(pool, 'Pool 24 should exist');

    // First digest
    const digest1 = pool.digest();
    // The digest should be a forge ByteStringBuffer
    assert(digest1 && typeof digest1.getBytes === 'function',
      'Digest should be a forge.util.ByteStringBuffer');
    const bytes1 = digest1.getBytes();

    // SHA‑256 produces a 32‑byte (256‑bit) digest
    assert.strictEqual(bytes1.length, 32,
      'Digest length should be 32 bytes (SHA‑256)');

    // A second call without adding new entropy should give the same result
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.strictEqual(bytes2, bytes1,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});