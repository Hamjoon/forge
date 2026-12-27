let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[0].digest', function(done) {
    // Create a fresh random instance so we don't interfere with global state
    const rng = node_forge.random.createInstance();
    const pool = rng.pools[0];

    // Add a known piece of entropy
    const entropy1 = 'abc';
    pool.addEntropy(entropy1, 0, 'test');

    // Compute the digest twice – it should be deterministic
    const digestHex1 = pool.digest().toHex();
    const digestHex2 = pool.digest().toHex();
    assert.strictEqual(digestHex1, digestHex2, 'Digest should be consistent without new entropy');

    // Verify that the digest matches a direct SHA‑256 of the same data
    const md = node_forge.md.sha256.create();
    md.update(entropy1);
    const expectedHex = md.digest().toHex();
    assert.strictEqual(digestHex1, expectedHex, 'Digest should equal SHA‑256 of the pool data');

    // Add more entropy and ensure the digest changes
    const entropy2 = 'def';
    pool.addEntropy(entropy2, 0, 'test2');
    const digestHex3 = pool.digest().toHex();
    assert.notStrictEqual(digestHex1, digestHex3, 'Digest should change after adding new entropy');

    done();
  });
});