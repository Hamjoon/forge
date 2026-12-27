let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].digest', function(done) {
    // Obtain a digest from the second entropy pool
    const digest = node_forge.random.pools[1].digest();

    // The digest should be a ByteStringBuffer instance
    assert(
      digest instanceof node_forge.util.ByteStringBuffer,
      'digest should be a ByteStringBuffer'
    );

    // The raw byte length of a SHA‑256 digest is 32 bytes
    assert.strictEqual(
      digest.length(),
      32,
      `digest length should be 32 bytes, got ${digest.length()}`
    );

    // The hexadecimal representation should be 64 characters long
    const hex = digest.toHex();
    assert.strictEqual(
      typeof hex,
      'string',
      'hex representation should be a string'
    );
    assert.strictEqual(
      hex.length,
      64,
      `hex length should be 64 characters, got ${hex.length}`
    );

    // NOTE:
    // node-forge's entropy pools are deterministic until new entropy is added.
    // Calling `digest()` twice in a row without seeding the pool will return the
    // same value, so we no longer assert that the digests differ.
    // If you need differing digests, add entropy between calls, e.g.:
    //   node_forge.random.collectEntropy(32);
    //   const digest2 = node_forge.random.pools[1].digest();

    done();
  });
});