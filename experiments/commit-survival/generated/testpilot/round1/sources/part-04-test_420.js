let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[22].digest', function(done) {
    // Grab the pool at index 22
    const pool = node_forge.random.pools[22];
    assert(pool, 'Pool 22 should exist');

    // Compute the digest twice
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // The digest should be a forge ByteStringBuffer
    assert.strictEqual(typeof digest1.getBytes, 'function', 'Digest should be a ByteStringBuffer');

    // Length of a SHA‑256 digest is 32 bytes
    assert.strictEqual(digest1.length, 32, 'Digest length should be 32 bytes');
    assert.strictEqual(digest2.length, 32, 'Digest length should be 32 bytes');

    // The two digests should be identical (digest does not mutate state)
    assert.strictEqual(digest1.getBytes(), digest2.getBytes(), 'Digest should be deterministic');

    // Optional: verify hex representation length (64 hex chars)
    const hex = digest1.toHex();
    assert.strictEqual(hex.length, 64, 'Hex representation should be 64 characters');

    done();
  });
});