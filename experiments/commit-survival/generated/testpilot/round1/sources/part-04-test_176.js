let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // <-- use a single reference for the library

describe('test node_forge', function () {
  it('test node_forge.aes.createDecryptionCipher', function (done) {
    // Fixed key and IV for reproducibility (16 bytes each for AES‑128)
    const keyBuf = forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const ivBuf  = forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex');

    // Convert the Forge buffers to raw byte strings – this is what the AES API expects
    const key = keyBuf.getBytes();
    const iv  = ivBuf.getBytes();

    const plaintext = 'Hello, world! This is a test.';
    const plainBuffer = forge.util.createBuffer(plaintext, 'utf8');

    // ---- Encryption (using the generic AES‑CBC cipher) -----------------
    const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(plainBuffer);
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- Decryption (using the function under test) --------------------
    // aes.createDecryptionCipher expects the key as a raw byte string
    const decryptCipher = forge.aes.createDecryptionCipher(key, 'CBC');
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();

    const decrypted = decryptCipher.output.toString(); // defaults to 'utf8'

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});