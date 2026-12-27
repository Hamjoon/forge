let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.random.pools[24].digest', function(done) {
    // Grab the 25th pool (index 24) which is a SHA‑256 digest instance
    const pool = node_forge.random.pools[24];

    // Ensure the pool is in a clean state before we start
    if (typeof pool.start === 'function') {
      pool.start();
    }

    // Feed a known message – the SHA‑256 of "abc" is well‑known
    pool.update('abc');

    // Compute the digest; the returned object is a ByteStringBuffer
    const digestBuffer = pool.digest();

    // Convert the raw bytes to a hex string for easy comparison
    const digestHex = node_forge.util.bytesToHex(
      typeof digestBuffer.getBytes === 'function'
        ? digestBuffer.getBytes()
        : digestBuffer.bytes()
    );

    // Expected SHA‑256 hash of "abc"
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

    // Verify that the pool’s digest matches the known value
    assert.strictEqual(digestHex, expected);
    done();
  });
});