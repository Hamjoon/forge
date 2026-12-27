let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.des.createEncryptionCipher', function (done) {
    // 8‑byte DES key and IV (both must be exactly 8 bytes)
    const key = forge.util.createBuffer('01234567', 'utf8'); // 8‑byte key
    const iv  = forge.util.createBuffer('12345678', 'utf8'); // 8‑byte IV

    // Choose a mode supported by node‑forge (CBC is common)
    const mode = 'CBC';

    // ---- Encryption -------------------------------------------------
    const encryptCipher = forge.des.createEncryptionCipher(key, mode);
    // NOTE: start expects an object with an `iv` property
    encryptCipher.start({ iv: iv });

    const plaintext = 'Hello World!';
    encryptCipher.update(forge.util.createBuffer(plaintext, 'utf8'));
    encryptCipher.finish();

    const encrypted = encryptCipher.output.getBytes();

    // ---- Decryption -------------------------------------------------
    const decryptCipher = forge.des.createDecryptionCipher(key, mode);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encrypted, 'raw'));
    decryptCipher.finish();

    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});