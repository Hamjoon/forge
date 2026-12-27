let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[25].digest', function (done) {
    // Obtain the digest from the 26th entropy pool
    const rawDigest = node_forge.random.pools[25].digest();

    // node‑forge 0.10+ may return a Buffer (object) instead of a raw byte string.
    // Normalise it to a byte‑string so the rest of the test works for both cases.
    let digest;
    if (Buffer.isBuffer(rawDigest)) {
      // Convert Buffer → binary string (each byte as a character)
      digest = rawDigest.toString('binary');
    } else {
      // Assume the older API already returns a binary string
      digest = rawDigest;
    }

    // The digest should now be a non‑empty string (raw bytes)
    assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
    assert.ok(digest.length > 0, 'Digest should not be empty');

    // If the util API is available, verify that the hex representation is well‑formed
    if (node_forge.util && typeof node_forge.util.bytesToHex === 'function') {
      const hex = node_forge.util.bytesToHex(digest);
      // Hex string length must be even (two characters per byte)
      assert.strictEqual(hex.length % 2, 0, 'Hex representation length should be even');
    }

    done();
  });
});