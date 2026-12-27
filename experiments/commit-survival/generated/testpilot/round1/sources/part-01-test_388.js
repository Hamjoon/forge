let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[17].digest', function(done) {
    // Grab the specific random pool
    const pool = node_forge.random.pools[17];
    // Basic sanity checks
    assert.ok(pool, 'Pool 17 should exist');
    assert.equal(typeof pool.digest, 'function', 'Pool should have a digest method');

    // First digest
    const digest1 = pool.digest();
    assert.ok(digest1, 'Digest should be returned');
    // forge.util.ByteStringBuffer has a getBytes method
    assert.equal(typeof digest1.getBytes, 'function', 'Digest should be a ByteStringBuffer');

    const bytes1 = digest1.getBytes();
    // SHA‑256 output is 32 bytes
    assert.equal(bytes1.length, 32, 'Digest length should be 32 bytes');

    // Second digest without any state change should be identical
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.strictEqual(bytes2, bytes1, 'Digest should be deterministic across calls');

    done();
  });
});