let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.rc2 encryption/decryption', function (done) {
    // Generate a random 128‑bit key (16 bytes)
    const key = forge.random.getBytesSync(16);
    const bits = 128;                     // effective key size for RC2
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // RC2 works with an 8‑byte IV (block size = 64 bits)
    const iv = forge.random.getBytesSync(8);

    // ---- Encryption ----------------------------------------------------
    // createCipher / createDecipher are the current APIs (createEncryptionCipher
    // and createDecryptionCipher are deprecated and can throw the
    // “getInt16Le” error you saw).
    const encryptCipher = forge.rc2.createCipher(key, bits);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(forge.util.createBuffer(plaintext));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // ---- Decryption ----------------------------------------------------
    const decryptCipher = forge.rc2.createDecipher(key, bits);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encrypted));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});