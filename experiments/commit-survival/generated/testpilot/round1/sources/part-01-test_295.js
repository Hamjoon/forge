let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test DES‑ECB encryption with a known vector', function (done) {
    // Known DES test vector (ECB, single block)
    const keyHex = '0123456789ABCDEF';
    const plaintextHex = '0123456789ABCDEF';
    const expectedCipherHex = '85E813540F0AB405';

    // Convert hex strings to byte strings used by node‑forge
    const key = forge.util.hexToBytes(keyHex);
    const plaintext = forge.util.hexToBytes(plaintextHex);

    // Create a DES‑ECB cipher and encrypt the block
    const cipher = forge.cipher.createCipher('DES-ECB', key);
    cipher.start();                         // ECB does not use an IV
    cipher.update(forge.util.createBuffer(plaintext));
    cipher.finish();

    // Convert the encrypted result back to hex for comparison
    const encryptedHex = forge.util
      .bytesToHex(cipher.output.getBytes())
      .toUpperCase();

    // Verify that the output matches the expected ciphertext
    assert.strictEqual(encryptedHex, expectedCipherHex);
    done();
  });
});