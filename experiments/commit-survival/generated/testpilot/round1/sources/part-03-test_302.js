let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.random.pools[3].digest', function (done) {
    // Verify that the pool exists
    const pool = node_forge.random.pools[3];
    assert(pool, 'Expected pool at index 3 to exist');

    // Call digest and validate its type/length.
    // In recent versions `pool.digest()` returns a Buffer (node) rather than a raw string.
    const digest = pool.digest();

    // Accept either a Buffer or a binary string.
    const digestBuf = Buffer.isBuffer(digest)
      ? digest
      : Buffer.from(digest, 'binary');

    // The digest should be 20 bytes (SHA‑1).
    assert.strictEqual(digestBuf.length, 20, 'Digest should be 20 bytes long');

    // A second call should also return a Buffer/string of the same length.
    const digest2 = pool.digest();
    const digestBuf2 = Buffer.isBuffer(digest2)
      ? digest2
      : Buffer.from(digest2, 'binary');

    assert.strictEqual(digestBuf2.length, 20, 'Second digest should also be 20 bytes long');

    done();
  });
});