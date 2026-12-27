let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.md.sha512.sha256.create', function(done) {
    // Create a SHA-512/256 message digest using node-forge
    const md = node_forge.md.sha512.sha256.create();

    // Verify that the returned object has the expected API
    assert.strictEqual(typeof md.update, 'function', 'md.update should be a function');
    assert.strictEqual(typeof md.digest, 'function', 'md.digest should be a function');

    // Hash a known string
    const testString = 'The quick brown fox jumps over the lazy dog';
    md.update(testString);
    const forgeDigest = md.digest();

    // The digest should be 256 bits (32 bytes) long
    assert.strictEqual(forgeDigest.length(), 32, 'SHA-512/256 digest length should be 32 bytes');

    // Compute the same hash using Node's built‑in crypto module for verification
    const crypto = require('crypto');
    const expectedHex = crypto.createHash('sha512-256').update(testString).digest('hex');

    // Compare the hex representations
    assert.strictEqual(forgeDigest.toHex(), expectedHex, 'node-forge SHA-512/256 output should match crypto output');

    done();
  });
});