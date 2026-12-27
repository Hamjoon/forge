let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[20].digest', function(done) {
    // Grab the 21st entropy pool (index 20)
    const pool = node_forge.random.pools[20];
    assert(pool, 'Expected pool at index 20 to exist');

    // First digest
    const digest1 = pool.digest();
    // Ensure we got a forge ByteStringBuffer (has .bytes method)
    assert(digest1 && typeof digest1.bytes === 'function',
      'Digest should be a forge ByteStringBuffer');

    const raw1 = digest1.bytes();
    // SHA‑256 digest length is 32 bytes
    assert.strictEqual(raw1.length, 32,
      'Digest should be exactly 32 bytes (256 bits)');

    // Second digest without any state change – should be identical
    const digest2 = pool.digest();
    const raw2 = digest2.bytes();
    assert.strictEqual(raw2, raw1,
      'Digest should be deterministic when the pool state is unchanged');

    done();
  });
});