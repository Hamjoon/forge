let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[6].digest', function(done) {
    // Grab the 7th pool (index 6) from the global random pools
    const pool = node_forge.random.pools[6];

    // Ensure the pool is in a known state by adding deterministic entropy.
    // The second argument is an estimate of the entropy bits; we use 24 bits
    // for the three-byte string "abc".
    pool.addEntropy('abc', 24, 'test');

    // Compute the digest
    const digest = pool.digest();

    // The digest should be a forge ByteStringBuffer (has getBytes method)
    assert.ok(digest && typeof digest.getBytes === 'function',
      'digest should be a forge ByteStringBuffer');

    // The SHA‑256 digest length must be exactly 32 bytes
    const bytes = digest.getBytes();
    assert.strictEqual(bytes.length, 32,
      `digest length should be 32 bytes, got ${bytes.length}`);

    // Calling digest again without changing the pool should yield the same result
    const digest2 = pool.digest();
    assert.strictEqual(digest2.getBytes(), bytes,
      'digest should be deterministic for the same pool state');

    done();
  });
});