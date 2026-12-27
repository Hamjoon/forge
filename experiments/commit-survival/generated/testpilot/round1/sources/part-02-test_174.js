let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.aes.createEncryptionCipher', function (done) {
    // Prepare a 128‑bit key and IV (as Forge byte buffers)
    const key = forge.util.createBuffer(forge.random.getBytesSync(16));
    const iv  = forge.util.createBuffer(forge.random.getBytesSync(16));
    const mode = 'CBC';

    // Plaintext to encrypt
    const plaintext = 'Hello, world!';

    // ---------- Encryption ----------
    const encryptCipher = forge.aes.createEncryptionCipher(key, mode);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(forge.util.createBuffer(plaintext));
    encryptCipher.finish();
    const encrypted = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = forge.aes.createDecryptionCipher(key, mode);
    decryptCipher.start({ iv: iv });
    decryptCipher.update(forge.util.createBuffer(encrypted));
    const success = decryptCipher.finish();
    const decrypted = decryptCipher.output.getBytes();

    // Verify that decryption succeeded and matches the original plaintext
    assert.strictEqual(success, true);
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});