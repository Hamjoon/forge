let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test AES‑CFB encrypt/decrypt', function (done) {
    // Prepare key, IV and plaintext
    const keyHex = '00112233445566778899aabbccddeeff';
    const ivHex  = '0102030405060708090a0b0c0d0e0f10';
    const key = forge.util.hexToBytes(keyHex);
    const iv  = forge.util.hexToBytes(ivHex);
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    // create a cipher in CFB mode
    const cipher = forge.cipher.createCipher('AES-CFB', key);
    // start the cipher with the IV; true => encrypt (default)
    cipher.start({ iv: iv });
    // feed the plaintext (as a buffer) into the cipher
    cipher.update(forge.util.createBuffer(plaintext));
    // finish the encryption process
    cipher.finish();

    // ciphertext as a binary string
    const ciphertext = cipher.output.getBytes();

    // ---------- Decryption ----------
    // create a decipher (same algorithm, same key)
    const decipher = forge.cipher.createDecipher('AES-CFB', key);
    // start the decipher with the same IV
    decipher.start({ iv: iv });
    // feed the ciphertext into the decipher
    decipher.update(forge.util.createBuffer(ciphertext));
    // finish the decryption process
    decipher.finish();

    // recovered plaintext
    const decrypted = decipher.output.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});