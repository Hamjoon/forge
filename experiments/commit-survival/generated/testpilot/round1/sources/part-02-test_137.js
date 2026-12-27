let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.cipher.modes.ecb.prototype.encrypt', function (done) {
    // 128‑bit key and plaintext (hex strings)
    const keyHex   = '00112233445566778899aabbccddeeff';
    const plainHex = '00112233445566778899aabbccddeeff';

    // Convert the hex strings to binary strings that forge expects
    const keyBytes   = forge.util.hexToBytes(keyHex);
    const plaintext  = forge.util.createBuffer(plainHex, 'hex');

    // ---------- High‑level API (reference) ----------
    const cipher = forge.cipher.createCipher('AES-ECB', keyBytes);
    cipher.start();               // ECB does not use an IV
    cipher.update(plaintext);
    cipher.finish();
    const expectedCiphertext = cipher.output.getBytes();

    // ---------- Low‑level ECB encrypt ----------
    const cipherLow = forge.cipher.createCipher('AES-ECB', keyBytes);
    cipherLow.start();

    // Fresh input buffer (the high‑level call consumed the previous one)
    const input  = forge.util.createBuffer(plainHex, 'hex');
    const output = forge.util.createBuffer();

    // Call the internal encrypt method; it returns true on success
    const result = cipherLow.mode.encrypt(input, output, true);
    assert.strictEqual(result, true, 'encrypt should return true');

    // Verify that the ciphertext matches the high‑level result
    const actualCiphertext = output.getBytes();
    assert.strictEqual(
      actualCiphertext,
      expectedCiphertext,
      'ciphertext from low‑level encrypt should match high‑level encrypt'
    );

    done();
  });
});