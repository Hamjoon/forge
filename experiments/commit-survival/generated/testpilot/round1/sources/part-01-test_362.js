let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[12].update', function(done) {
    // Create a fresh random instance – this exposes the internal pools array.
    const random = forge.random.createInstance();

    // Grab the 13th pool (index 12).  The default instance creates a
    // sufficient number of pools (24), so index 12 should be valid.
    const pool = random.pools[12];

    // Ensure the pool has the expected properties
    assert(pool.md, 'pool should have an md object');
    assert(pool._input, 'pool should have an input buffer');

    // Record the initial message length
    const initialLen = pool.md.messageLength;

    // Simple ASCII update – length should increase by the number of bytes (3)
    const ret1 = pool.update('abc');
    assert.strictEqual(ret1, pool.md, 'update should return the md object');
    assert.strictEqual(
      pool.md.messageLength,
      initialLen + 3,
      'messageLength should increase by 3 after updating with "abc"'
    );

    // UTF‑8 update – the character "é" is two bytes in UTF‑8
    const beforeUtf8 = pool.md.messageLength;
    const ret2 = pool.update('é', 'utf8');
    assert.strictEqual(ret2, pool.md, 'update should return the md object');
    // "é" encoded as UTF‑8 yields 2 bytes, so length should increase by 2
    assert.strictEqual(
      pool.md.messageLength,
      beforeUtf8 + 2,
      'messageLength should increase by 2 after UTF‑8 update with "é"'
    );

    // Verify that the internal input buffer has been compacted if needed.
    // The buffer length should be a multiple of the processed block size (64 for SHA‑1/MD5).
    // We simply ensure that the buffer still exists and is a forge.util.ByteStringBuffer.
    assert(pool._input, 'input buffer should still exist after update');
    assert(
      typeof pool._input.getBytes === 'function',
      'input buffer should be a ByteStringBuffer'
    );

    done();
  });
});