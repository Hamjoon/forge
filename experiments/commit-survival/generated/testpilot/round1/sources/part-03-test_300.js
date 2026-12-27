let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[3].digest', function(done) {
    // Grab the fourth entropy pool (index 3)
    const pool = node_forge.random.pools[3];

    // First digest
    const digest1 = pool.digest();
    // Ensure the returned object behaves like a ByteStringBuffer
    assert(digest1 && typeof digest1.getBytes === 'function',
      'digest() should return a ByteStringBuffer');

    // Extract the raw bytes and verify length (SHA‑256 => 32 bytes)
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'SHA‑256 digest should be exactly 32 bytes');

    // Second digest – should be different from the first (extremely high probability)
    const bytes2 = pool.digest().getBytes();
    assert.notStrictEqual(bytes1, bytes2,
      'Two consecutive digests should not be identical');

    done();
  });
});