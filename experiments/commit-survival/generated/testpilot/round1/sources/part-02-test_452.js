let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[28].digest', function(done) {
    // Grab the specific pool
    const pool = forge.random.pools[28];

    // Seed the pool with deterministic data so the result is repeatable.
    // The pool is a ByteStringBuffer, so we add data with `putBytes`.
    pool.putBytes('deterministic-test-data');

    // Compute the digest
    const digest = pool.digest();

    // Verify that the result is a ByteStringBuffer (has getBytes method)
    assert(digest && typeof digest.getBytes === 'function',
      'digest should be a ByteStringBuffer');

    // Verify the digest length is 32 bytes (256 bits)
    assert.strictEqual(digest.length(), 32,
      'digest length should be 32 bytes');

    // Verify that calling digest again yields the same value (state is not mutated)
    const digest2 = pool.digest();
    assert.strictEqual(digest.toHex(), digest2.toHex(),
      'digest should be deterministic across calls');

    done();
  });
});