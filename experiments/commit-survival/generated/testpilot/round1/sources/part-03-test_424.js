let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.random.pools[27].digest', function(done) {
    const forge = node_forge;
    const pool = forge.random.pools[27];

    // Reset the pool to a clean, deterministic state.
    // These are the internal fields used by the digest implementation.
    pool._input = forge.util.createBuffer();               // no pending input bytes
    pool.md = forge.md.sha256.create();                    // fresh SHA‑256 instance
    pool.fullMessageLength = [0, 0];                       // length = 0 bytes
    pool.messageLengthSize = 8;                            // SHA‑256 length field size (bytes)
    pool.blockLength = 64;                                 // SHA‑256 block size (bytes)
    pool._padding = String.fromCharCode(0x80) + '\x00'.repeat(63); // standard padding

    // Compute the digest from the pool.
    const actualHex = pool.digest().toHex();

    // Expected digest is SHA‑256 of an empty string.
    const expectedHex = forge.sha256.create().digest().toHex();

    assert.strictEqual(actualHex, expectedHex);
    done();
  });
});