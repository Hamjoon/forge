let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[8].digest', function(done) {
    // Create a fresh random instance so the pool is in a known state
    const rng = node_forge.random.createInstance();
    const pool = rng.pools[8];

    // Known input data
    const data = 'The quick brown fox jumps over the lazy dog';

    // Add the data as entropy (bits = bytes * 8)
    pool.addEntropy(data, data.length * 8);

    // Compute the digest produced by the pool
    const poolDigestBuffer = pool.digest();               // forge.util.ByteStringBuffer
    const poolDigestBytes = poolDigestBuffer.bytes();      // raw bytes
    const poolDigestHex = node_forge.util.bytesToHex(poolDigestBytes);

    // Compute the expected SHA‑256 digest of the same data using forge directly
    const sha256 = node_forge.sha256.create();
    sha256.update(data);
    const expectedBytes = sha256.digest().bytes();         // raw bytes
    const expectedHex = node_forge.util.bytesToHex(expectedBytes);

    // Verify that the pool digest matches the expected SHA‑256 value
    assert.strictEqual(poolDigestHex, expectedHex);
    done();
  });
});