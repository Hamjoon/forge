let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].digest', function(done) {
    // Grab the first random pool
    const pool = node_forge.random.pools[0];
    assert(pool, 'Random pool should exist');

    // Compute a digest of the pool's current state
    const digestBuf = pool.digest();

    // The digest should be a forge ByteStringBuffer
    assert(digestBuf && typeof digestBuf.getBytes === 'function',
      'Digest should be a forge.util.ByteStringBuffer');

    // Extract the raw bytes and verify length (SHA‑256 => 32 bytes)
    const bytes = digestBuf.getBytes();
    assert.strictEqual(bytes.length, 32, 'Digest length should be 32 bytes');

    // Calling digest again without modifying the pool should give the same result
    const digestBuf2 = pool.digest();
    assert.strictEqual(digestBuf2.getBytes(), bytes,
      'Digest should be deterministic when pool state is unchanged');

    done();
  });
});