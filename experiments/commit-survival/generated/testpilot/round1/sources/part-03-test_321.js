let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[7].digest', function(done) {
    // Grab the 8th entropy pool (index 7)
    const pool = node_forge.random.pools[7];

    // First digest
    const digest1 = pool.digest();
    // Ensure we got a ByteStringBuffer
    assert.ok(digest1 && typeof digest1.bytes === 'function',
      'digest() should return a ByteStringBuffer');

    // The SHA‑256 digest should be 32 bytes long
    const bytes1 = digest1.bytes(); // does not consume the buffer
    assert.strictEqual(bytes1.length, 32, 'SHA‑256 digest length should be 32 bytes');

    // Convert to hex for easy comparison
    const hex1 = node_forge.util.bytesToHex(bytes1);

    // Second digest – should be identical because digest() does not modify state
    const digest2 = pool.digest();
    const bytes2 = digest2.bytes();
    const hex2 = node_forge.util.bytesToHex(bytes2);

    // The two digests must be equal in value
    assert.strictEqual(hex1, hex2, 'Two consecutive digests must be identical');

    // They should be different objects (i.e., not the same reference)
    assert.notStrictEqual(digest1, digest2, 'Digest calls should return distinct buffer objects');

    done();
  });
});