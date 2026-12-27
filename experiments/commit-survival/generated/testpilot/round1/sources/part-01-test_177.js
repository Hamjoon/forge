let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.gcm.prototype.tableMultiply', function (done) {
    // Create a GCM mode instance (no `new` – the mode is a factory function)
    const gcm = forge.cipher.modes.gcm();

    // The multiplicative identity in GF(2^128) is 0x...0001 (big‑endian)
    const identity = new Uint8Array(16);
    identity[15] = 1; // set the least‑significant bit

    // Pre‑compute the multiplication table for the identity element.
    // After this, tableMultiply(x) should return x unchanged.
    gcm._precomputeTable(identity);

    // Test vector – any 16‑byte block
    const x = new Uint8Array([
      0x00, 0x11, 0x22, 0x33,
      0x44, 0x55, 0x66, 0x77,
      0x88, 0x99, 0xaa, 0xbb,
      0xcc, 0xdd, 0xee, 0xff
    ]);

    // Perform the multiplication
    const result = gcm.tableMultiply(x);

    // Verify the result is a Uint8Array of length 16
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(result.length, 16, 'Result should have length 16');

    // Since we used the identity element, the output must equal the input
    assert.deepStrictEqual(result, x, 'tableMultiply should return the input unchanged for identity H');

    done();
  });
});