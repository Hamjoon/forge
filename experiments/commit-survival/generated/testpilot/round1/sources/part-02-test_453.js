let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[28].digest', function(done) {
    // Grab the specific random pool
    const pool = node_forge.random.pools[28];
    // Basic sanity checks
    assert(pool, 'Pool 28 should exist');
    assert.strictEqual(typeof pool.digest, 'function', 'Pool should have a digest method');

    // First digest
    const digest1 = pool.digest();
    // The digest should be a forge ByteStringBuffer (has getBytes)
    assert(digest1 && typeof digest1.getBytes === 'function', 'Digest should be a ByteStringBuffer');
    const bytes1 = digest1.getBytes();

    // SHA‑256 produces 32‑byte output
    assert.strictEqual(bytes1.length, 32, 'Digest length should be 32 bytes');

    // Second digest – should be identical (digest does not mutate state)
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.strictEqual(bytes1, bytes2, 'Digest should be deterministic between calls');

    done();
  });
});