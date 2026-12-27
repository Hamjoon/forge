let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[19].digest', function(done) {
    // Grab the 20th entropy pool (index 19)
    const pool = node_forge.random.pools[19];

    // Obtain a digest from the pool
    const digest1 = pool.digest();

    // The digest should be a forge ByteStringBuffer
    assert(digest1 && typeof digest1.getBytes === 'function',
      'digest should be a forge.util.ByteStringBuffer');

    // The underlying byte string must be 32 bytes (SHA‑256 output)
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32,
      'SHA‑256 digest length should be 32 bytes');

    // Calling digest again without adding new entropy should be deterministic
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.strictEqual(bytes2, bytes1,
      'Digest should be deterministic when no new entropy is added');

    done();
  });
});