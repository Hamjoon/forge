let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[5].digest', function(done) {
    // Access the specific random pool
    const pool = node_forge.random.pools[5];

    // First digest
    const digest1 = pool.digest();
    const hex1 = node_forge.util.bytesToHex(digest1.bytes());

    // The digest should be 32 bytes => 64 hex characters
    assert.strictEqual(hex1.length, 64, 'Digest should be 32 bytes (64 hex chars)');

    // Second digest without adding any new entropy should be identical
    const digest2 = pool.digest();
    const hex2 = node_forge.util.bytesToHex(digest2.bytes());

    assert.strictEqual(hex2, hex1, 'Digest should be deterministic when pool state is unchanged');

    done();
  });
});