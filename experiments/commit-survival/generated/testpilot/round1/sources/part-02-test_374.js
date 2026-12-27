let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[12].digest', function(done) {
    // Obtain the 13th entropy pool (index 12)
    const pool = node_forge.random.pools[12];
    assert(pool, 'Pool 12 should exist');
    assert.strictEqual(typeof pool.digest, 'function', 'Pool should expose a digest() method');

    // First digest
    const digest1 = pool.digest();
    // The digest should be a ByteStringBuffer (has getBytes / toHex etc.)
    assert(digest1 && typeof digest1.getBytes === 'function', 'Digest should be a ByteStringBuffer');

    // SHA‑256 produces 32‑byte output
    const bytes1 = digest1.getBytes();
    assert.strictEqual(bytes1.length, 32, 'Digest length should be 32 bytes');

    // Add some entropy so that the internal state changes.
    // addEntropy(numBytes, entropyEstimate, source)
    pool.addEntropy(1, 0, 'test‑entropy');

    // Second digest – now the output should differ from the first one.
    const digest2 = pool.digest();
    const bytes2 = digest2.getBytes();
    assert.notStrictEqual(bytes1, bytes2, 'Two consecutive digests should differ');

    done();
  });
});