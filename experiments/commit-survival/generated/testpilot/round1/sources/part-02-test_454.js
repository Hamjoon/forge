let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[28].digest', function (done) {
    // Verify that the random pools array exists
    const pools = node_forge.random.pools;
    assert.ok(Array.isArray(pools), 'node_forge.random.pools should be an array');

    // If the pool at index 28 does not exist, skip the test (some builds may have fewer pools)
    if (!pools[28]) {
      this.skip();
      return done();
    }

    // Helper to decide whether a value is a string, Buffer or Uint8Array
    const isStringOrBinary = (val) =>
      typeof val === 'string' ||
      (typeof Buffer !== 'undefined' && Buffer.isBuffer(val)) ||
      (typeof Uint8Array !== 'undefined' && val instanceof Uint8Array);

    // Call the digest method
    const digest = pools[28].digest();

    // The digest should be a non‑empty binary value (string, Buffer or Uint8Array)
    assert.ok(isStringOrBinary(digest), 'digest should be a string, Buffer, or Uint8Array');
    // Normalise length check for the three possible types
    const digestLength = typeof digest === 'string' ? digest.length : digest.length;
    assert.ok(digestLength > 0, 'digest should not be empty');

    // Optionally, ensure the digest is consistent in type across calls
    const secondDigest = pools[28].digest();
    assert.ok(isStringOrBinary(secondDigest), 'second digest should also be a string, Buffer, or Uint8Array');

    done();
  });
});