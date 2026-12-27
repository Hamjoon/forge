let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[15].digest', function(done) {
    // Grab the specific entropy pool
    const pool = forge.random.pools[15];
    assert(pool, 'The pool at index 15 should exist');

    // First digest – should be a Forge buffer of 32 bytes
    const digest1 = pool.digest();
    // Forge buffers expose either .bytes() or .getBytes()
    const bytes1 = typeof digest1.bytes === 'function' ? digest1.bytes() : digest1.getBytes();
    assert.strictEqual(bytes1.length, 32, 'Digest length must be 32 bytes');

    // Second digest without adding entropy – should be identical
    const digest2 = pool.digest();
    const bytes2 = typeof digest2.bytes === 'function' ? digest2.bytes() : digest2.getBytes();
    assert.strictEqual(bytes1, bytes2, 'Digest must be deterministic when no new entropy is added');

    // Add some entropy and ensure the digest changes.
    // node-forge does not expose `addEntropy` on the pool directly; instead we use
    // the public `collectEntropy` API which feeds data into the global entropy pool.
    // This will affect the digest of the specific pool we are testing.
    forge.random.collectEntropy('test-entropy');

    const digest3 = pool.digest();
    const bytes3 = typeof digest3.bytes === 'function' ? digest3.bytes() : digest3.getBytes();
    assert.notStrictEqual(bytes1, bytes3, 'Digest should change after adding entropy');

    done();
  });
});