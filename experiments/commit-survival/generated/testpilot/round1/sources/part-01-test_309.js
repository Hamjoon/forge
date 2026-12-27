let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].digest', function(done) {
    // Obtain a digest from the second entropy pool
    const digest = node_forge.random.pools[1].digest();

    // The digest should be a ByteStringBuffer instance
    assert(digest instanceof node_forge.util.ByteStringBuffer,
      'digest should be a ByteStringBuffer');

    // The raw byte length of a SHA‑256 digest is 32 bytes
    assert.strictEqual(digest.length(), 32,
      `digest length should be 32 bytes, got ${digest.length()}`);

    // The hexadecimal representation should be 64 characters long
    const hex = digest.toHex();
    assert.strictEqual(typeof hex, 'string',
      'hex representation should be a string');
    assert.strictEqual(hex.length, 64,
      `hex length should be 64 characters, got ${hex.length}`);

    // Ensure that calling digest again yields a different value
    // (entropy pools are stateful, so the output should change)
    const digest2 = node_forge.random.pools[1].digest();
    assert.notStrictEqual(digest.getBytes(), digest2.getBytes(),
      'consecutive digests should differ');

    done();
  });
});