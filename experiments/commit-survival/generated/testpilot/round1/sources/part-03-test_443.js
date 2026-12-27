let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[31].digest', function(done) {
    // Grab the 32nd entropy pool (index 31)
    const pool = node_forge.random.pools[31];

    // Compute two digests without adding any new entropy
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Verify that a digest object was returned
    assert.ok(digest1, 'First digest should be truthy');
    assert.ok(digest2, 'Second digest should be truthy');

    // The SHA‑256 digest should be exactly 32 bytes long
    assert.strictEqual(digest1.bytes().length, 32, 'Digest length should be 32 bytes');
    assert.strictEqual(digest2.bytes().length, 32, 'Digest length should be 32 bytes');

    // With no new entropy added, successive digests must be identical
    assert.strictEqual(digest1.toHex(), digest2.toHex(),
      'Two consecutive digests without new entropy should match');

    done();
  });
});