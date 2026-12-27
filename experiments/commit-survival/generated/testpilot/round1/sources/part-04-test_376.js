let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[14].digest', function(done) {
    // Grab the 15th random pool (index 14)
    const pool = node_forge.random.pools[14];
    assert(pool, 'Pool 14 should exist');

    // Compute the digest twice without adding any new entropy
    const digest1 = pool.digest();
    const digest2 = pool.digest();

    // Convert the ByteStringBuffer results to hex strings
    const hex1 = node_forge.util.bytesToHex(digest1.bytes());
    const hex2 = node_forge.util.bytesToHex(digest2.bytes());

    // SHA‑256 produces 32 bytes => 64 hex characters
    assert.strictEqual(hex1.length, 64, 'Digest length should be 64 hex characters');
    // The two digests should be identical because the pool state hasn't changed
    assert.strictEqual(hex1, hex2, 'Digest should be deterministic without new entropy');

    done();
  });
});