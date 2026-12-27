let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[1].digest', function(done) {
    // Obtain the digest from the second entropy pool
    const digest = node_forge.random.pools[1].digest();

    // In recent versions of node-forge the digest is returned as a Buffer.
    // Verify that we indeed got a Buffer (or a Uint8Array‑like object) and that
    // its length matches the MD5 output size (16 bytes).
    const isBuffer = Buffer.isBuffer(digest) ||
                     (typeof digest === 'object' && typeof digest.length === 'number');
    assert.ok(isBuffer, 'Digest should be a Buffer (or Buffer‑like object)');

    // Buffer length is measured in bytes, so we can check directly.
    assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

    // Ensure that calling digest again without adding new entropy returns the same result.
    // For Buffer objects we need a deep equality check.
    const digestAgain = node_forge.random.pools[1].digest();
    assert.deepStrictEqual(digest, digestAgain, 'Digest should be deterministic without new entropy');

    done();
  });
});