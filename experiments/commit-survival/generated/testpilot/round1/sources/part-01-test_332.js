let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[5].digest', function () {
    // Obtain the digest from the 6th entropy pool (index 5)
    const digest = forge.random.pools[5].digest();

    // In node‑forge a digest is a ByteString object, not a primitive string
    assert.strictEqual(
      typeof digest,
      'object',
      'Digest should be an object (ByteString)'
    );

    // The raw digest length should be 32 bytes (256 bits) for SHA‑256
    // ByteString objects expose a .length property with the byte count
    assert.strictEqual(
      digest.length,
      32,
      'Digest length should be 32 bytes'
    );

    // The digest should expose a toHex() method that returns a hex string of length 64
    assert.strictEqual(
      typeof digest.toHex,
      'function',
      'Digest should have a toHex method'
    );
    const hex = digest.toHex();
    assert.strictEqual(
      typeof hex,
      'string',
      'Hex representation should be a string'
    );
    assert.strictEqual(
      hex.length,
      64,
      'Hex representation should be 64 characters'
    );
  });
});