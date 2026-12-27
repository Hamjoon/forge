let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.random.pools[26].digest', function(done) {
    const pool = node_forge.random.pools[26];
    // pool should exist
    assert(pool, 'Pool 26 should exist');

    // Get two digests back‑to‑back
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Verify the returned object looks like a forge ByteStringBuffer
    assert(digest1 && typeof digest1.bytes === 'function',
      'Digest should be a forge ByteStringBuffer');

    // SHA‑256 digest length must be 32 bytes
    assert.strictEqual(digest1.bytes().length, 32,
      'Digest length should be 32 bytes');

    // The digest operation is deterministic – repeated calls give the same result
    assert.strictEqual(digest1.bytes(), digest2.bytes(),
      'Digest should be deterministic across calls');

    done();
  });
});