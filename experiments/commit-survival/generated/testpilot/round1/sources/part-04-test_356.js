let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[10].digest', function(done) {
    // Grab the 11th random pool (index 10)
    const pool = node_forge.random.pools[10];
    // Ensure the pool object exists
    assert(pool, 'Random pool at index 10 should exist');

    // Compute the digest once
    const digest1 = pool.digest();
    // The digest should be a ByteStringBuffer
    assert(digest1 instanceof node_forge.util.ByteStringBuffer,
      'Digest should be a ByteStringBuffer');

    // The digest length must be 32 bytes (256 bits) for SHA‑256
    assert.strictEqual(digest1.length(), 32,
      `Digest length should be 32 bytes, got ${digest1.length()}`);

    // The hex representation should be 64 characters long
    const hex1 = node_forge.util.bytesToHex(digest1.bytes());
    assert.strictEqual(hex1.length, 64,
      `Hex string length should be 64, got ${hex1.length}`);

    // Compute the digest a second time without adding new entropy;
    // it should be identical to the first result.
    const digest2 = pool.digest();
    const hex2 = node_forge.util.bytesToHex(digest2.bytes());
    assert.strictEqual(hex2, hex1,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});