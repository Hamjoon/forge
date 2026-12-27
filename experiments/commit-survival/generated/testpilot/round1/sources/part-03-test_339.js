let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[11].digest', function(done) {
    // Grab the 12th random pool (index 11)
    const pool = node_forge.random.pools[11];
    assert(pool, 'Pool 11 should exist');

    // Compute a digest from the pool
    const digest = pool.digest();

    // The digest should be a ByteStringBuffer (has .bytes() and .length())
    assert(digest && typeof digest.bytes === 'function' && typeof digest.length === 'function',
      'Digest should be a ByteStringBuffer');

    // SHA‑256 produces 32 bytes (256 bits)
    assert.strictEqual(digest.length(), 32, 'Digest length should be 32 bytes');

    // Verify that the hex representation is 64 characters (2 chars per byte)
    const hex = node_forge.util.bytesToHex(digest.bytes());
    assert.strictEqual(hex.length, 64, 'Hex representation should be 64 characters');

    // Calling digest again without adding new entropy should still return a 32‑byte buffer
    const digest2 = pool.digest();
    assert.strictEqual(digest2.length(), 32, 'Second digest length should also be 32 bytes');

    done();
  });
});