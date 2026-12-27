let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[20].digest', function(done) {
    // Grab the 21st entropy pool (index 20)
    const pool = node_forge.random.pools[20];

    // First digest
    const digest1 = pool.digest();               // ByteStringBuffer
    // Verify the returned object is a forge buffer and has the correct size (256‑bit = 32 bytes)
    assert.ok(digest1 && typeof digest1.getBytes === 'function',
      'digest should return a forge ByteStringBuffer');
    assert.strictEqual(digest1.length(), 32,
      'SHA‑256 digest length should be 32 bytes');

    // Convert to hex and verify format (64 hex characters)
    const hex1 = digest1.toHex();
    assert.match(hex1, /^[0-9a-f]{64}$/, 'hex representation should be 64 hex chars');

    // Second digest without any state change – should be identical
    const digest2 = pool.digest();
    const hex2 = digest2.toHex();
    assert.strictEqual(hex1, hex2, 'Two consecutive digests should be identical');

    done();
  });
});