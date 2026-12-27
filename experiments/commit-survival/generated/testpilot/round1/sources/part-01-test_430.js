let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[25].digest', function(done) {
    // Grab the specific pool
    const pool = node_forge.random.pools[25];

    // Ensure the pool has some data – add a few bytes of entropy.
    // This is safe and does not rely on external resources.
    pool.collect(0); // collect zero‑length entropy to initialise internal buffers
    pool.addEntropy(node_forge.util.createBuffer('test'), 0, 0);

    // Compute the digest
    const digest = pool.digest();

    // Verify that the result is a forge ByteStringBuffer
    assert.ok(digest && typeof digest.getBytes === 'function',
      'digest should be a forge.util.ByteStringBuffer');

    // Verify the digest length is exactly 32 bytes (256 bits for SHA‑256)
    const bytes = digest.getBytes();
    assert.strictEqual(bytes.length, 32,
      `digest length should be 32 bytes, got ${bytes.length}`);

    // Calling digest again without adding more entropy should yield the same result
    const digest2 = pool.digest();
    assert.strictEqual(digest2.getBytes(), bytes,
      'subsequent digest calls should be deterministic when no new data is added');

    done();
  });
});