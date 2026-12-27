let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[16].digest', function(done) {
    // Grab the 16‑th entropy pool
    const pool = node_forge.random.pools[16];
    assert(pool, 'Pool 16 should exist');

    // Compute two digests without adding any new entropy
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Convert to hex strings for easy comparison
    const hex1 = node_forge.util.bytesToHex(digest1.getBytes());
    const hex2 = node_forge.util.bytesToHex(digest2.getBytes());

    // The digest should be 32 bytes (256 bits) long
    assert.strictEqual(digest1.getBytes().length, 32, 'First digest length should be 32 bytes');
    assert.strictEqual(digest2.getBytes().length, 32, 'Second digest length should be 32 bytes');

    // Repeated calls without new input must yield the same result
    assert.strictEqual(hex1, hex2, 'Digest should be deterministic when no new entropy is added');

    done();
  });
});