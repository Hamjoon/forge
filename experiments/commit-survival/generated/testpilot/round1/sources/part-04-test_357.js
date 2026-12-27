let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[10].digest', function(done) {
    // Grab the entropy pool at index 10
    const pool = node_forge.random.pools[10];
    assert(pool, 'Pool at index 10 should exist');

    // Compute the digest using the pool's built‑in method
    const digest = pool.digest();

    // Verify that the result looks like a forge ByteStringBuffer and is 32 bytes long
    assert(digest && typeof digest.getBytes === 'function',
      'Digest should be a forge ByteStringBuffer');
    assert.strictEqual(digest.length(), 32,
      'SHA‑256 digest should be exactly 32 bytes');

    // Manually compute the expected SHA‑256 of the pool's internal buffer
    const md = node_forge.md.sha256.create();
    // The pool stores its data in a private `_input` ByteStringBuffer
    const inputBytes = pool._input.getBytes ? pool._input.getBytes() : pool._input.bytes();
    md.update(inputBytes);
    const expected = md.digest();

    // The two digests must match
    assert.strictEqual(digest.toHex(), expected.toHex(),
      'Digest returned by pool.digest() must match manual SHA‑256');

    // Calling digest again should produce the same value (no state mutation)
    const digestAgain = pool.digest();
    assert.strictEqual(digestAgain.toHex(), expected.toHex(),
      'Repeated calls to pool.digest() should be identical');

    done();
  });
});