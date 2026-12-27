let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[19].digest', function(done) {
    // Obtain the digest from the 20th random pool (index 19)
    const digest1 = node_forge.random.pools[19].digest();

    // Verify that the result is a ByteStringBuffer
    assert(digest1 instanceof node_forge.util.ByteStringBuffer,
      'digest should be a ByteStringBuffer');

    // Verify that the digest length is exactly 32 bytes (SHA‑256 output)
    // ByteStringBuffer provides .length() method and .bytes() string length
    assert.strictEqual(digest1.length(), 32,
      `digest length should be 32 bytes, got ${digest1.length()}`);
    assert.strictEqual(digest1.bytes().length, 32,
      `digest bytes string length should be 32, got ${digest1.bytes().length}`);

    // Calling digest again without adding entropy should produce the same value
    const digest2 = node_forge.random.pools[19].digest();
    assert.strictEqual(digest1.bytes(), digest2.bytes(),
      'Repeated digest calls should return identical results when state is unchanged');

    done();
  });
});