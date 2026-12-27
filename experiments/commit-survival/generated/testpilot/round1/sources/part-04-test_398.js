let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[18].digest', function(done) {
    // Obtain the 19th entropy pool (index 18)
    const pool = node_forge.random.pools[18];
    assert(pool, 'Pool 18 should exist');

    // Compute the digest of the (currently empty) pool
    const digest = pool.digest();

    // Verify that the result is a forge ByteStringBuffer
    assert(typeof digest.getBytes === 'function', 'Digest should be a ByteStringBuffer');

    // Convert the digest to a hex string
    const hex = digest.toHex();

    // Expected SHA‑256 hash of an empty string
    const expected = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    // The pool starts empty, so its digest must match the SHA‑256 of an empty input
    assert.strictEqual(hex, expected, 'Digest of empty pool should match SHA‑256 of empty string');

    done();
  });
});