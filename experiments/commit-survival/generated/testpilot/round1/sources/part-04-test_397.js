let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[18].digest', function(done) {
    // Access the 19th random pool (index 18)
    const pool = node_forge.random.pools[18];
    assert.ok(pool, 'Pool 18 should exist');

    // Compute the digest twice – the operation should be pure (no state change)
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Verify the returned object looks like a forge ByteStringBuffer
    assert.ok(digest1 && typeof digest1.bytes === 'function',
      'Digest should be a forge ByteStringBuffer');

    // SHA‑256 produces a 32‑byte (256‑bit) output
    assert.strictEqual(digest1.length(), 32,
      'Digest length should be 32 bytes');

    // The two digests must be identical because digest does not modify the pool state
    assert.strictEqual(digest1.bytes(), digest2.bytes(),
      'Digest should be deterministic across calls');

    done();
  });
});