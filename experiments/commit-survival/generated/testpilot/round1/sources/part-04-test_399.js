let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.random.pools[18].digest', function (done) {
    // Verify the pool exists
    const pool = node_forge.random.pools[18];
    assert.ok(pool, 'Pool 18 should exist');

    // Call the digest method
    const digest = pool.digest();

    // -----------------------------------------------------------------
    // The digest implementation changed in newer versions of node‑forge:
    // it now returns a Buffer (or a forge ByteString object) instead of a
    // plain JavaScript string.  The test is updated to handle both cases.
    // -----------------------------------------------------------------

    // If a Buffer is returned, treat it as binary data.
    if (Buffer.isBuffer(digest)) {
      // Buffer length is already in bytes.
      assert.strictEqual(digest.length, 16, 'Digest length should be 16 bytes');
    } else {
      // For older versions that still return a string.
      assert.strictEqual(
        typeof digest,
        'string',
        'Digest should be a string'
      );
      assert.strictEqual(
        digest.length,
        16,
        'Digest length should be 16 bytes'
      );
    }

    done();
  });
});