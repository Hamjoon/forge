let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[4].digest', function(done) {
    // Grab the pool we want to test
    const pool = node_forge.random.pools[4];

    // The digest method should return a ByteStringBuffer containing a SHA‑256 hash
    // (32 bytes).  Verify the length and that repeated calls are deterministic.
    const firstDigest = pool.digest();   // ByteStringBuffer
    const secondDigest = pool.digest();  // should be identical

    // Ensure we got a ByteStringBuffer
    assert(firstDigest && typeof firstDigest.getBytes === 'function',
      'digest() should return a forge.util.ByteStringBuffer');

    // Verify length is exactly 32 bytes (256 bits)
    const firstBytes = firstDigest.getBytes();
    assert.strictEqual(firstBytes.length, 32,
      `Digest length should be 32 bytes, got ${firstBytes.length}`);

    // Verify that two successive digests are identical (no state change)
    const secondBytes = secondDigest.getBytes();
    assert.strictEqual(firstBytes, secondBytes,
      'Consecutive digest() calls should return the same value');

    done();
  });
});