let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[30].digest', function(done) {
    // Obtain the 31st entropy pool (index 30)
    const pool = node_forge.random.pools[30];
    assert.ok(pool, 'The random pool at index 30 should exist');

    // Compute the digest
    const digest = pool.digest();

    // Verify that the result is a ByteStringBuffer (has getBytes method)
    assert.ok(digest && typeof digest.getBytes === 'function',
      'Digest should be a forge.util.ByteStringBuffer');

    // The SHA‑256 digest must be exactly 32 bytes long
    assert.strictEqual(digest.length(), 32,
      'Digest length should be 32 bytes');

    // Convert to hex and verify length and format
    const hex = digest.toHex();
    assert.strictEqual(hex.length, 64,
      'Hex representation should be 64 characters long');
    assert.match(hex, /^[0-9a-f]+$/i,
      'Hex representation should contain only hexadecimal characters');

    done();
  });
});