let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[27].digest', function(done) {
    // Verify that the pool at index 27 exists
    const pool = node_forge.random.pools[27];
    assert(pool, 'Pool 27 should exist');

    // Call the digest method and verify its output
    const digest = pool.digest();

    // `digest` may be a Buffer (Node) or a string (browser).  Normalise it to a string.
    const digestStr = Buffer.isBuffer(digest) ? digest.toString('hex') : String(digest);

    // Now we can safely assert on the type and content.
    assert.strictEqual(typeof digestStr, 'string', 'Digest should be a string');
    assert(digestStr.length > 0, 'Digest should not be empty');

    // Calling digest again without adding new entropy should be deterministic
    const digest2 = pool.digest();
    const digest2Str = Buffer.isBuffer(digest2) ? digest2.toString('hex') : String(digest2);
    assert.strictEqual(digestStr, digest2Str, 'Digest should be deterministic without new entropy');

    done();
  });
});