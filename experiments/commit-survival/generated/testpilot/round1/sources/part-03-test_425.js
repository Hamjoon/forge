let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[27].digest', function(done) {
    // Grab the 28th entropy pool (index 27)
    const pool = node_forge.random.pools[27];
    assert(pool, 'Pool 27 should exist');

    // Compute the digest
    const digest = pool.digest();

    // Verify that the result is a ByteStringBuffer (has getBytes method)
    assert(digest && typeof digest.getBytes === 'function',
      'Digest should be a ByteStringBuffer');

    // Extract the raw bytes and check length (SHA‑256 => 32 bytes)
    const bytes = digest.getBytes();
    assert.strictEqual(bytes.length, 32, 'Digest length should be 32 bytes');

    // Convert to hex and verify hex string length (64 hex chars)
    const hex = node_forge.util.bytesToHex(bytes);
    assert.strictEqual(hex.length, 64, 'Hex string length should be 64 characters');

    done();
  });
});