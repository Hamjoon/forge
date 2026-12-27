let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.cipher.modes.gcm.prototype.encrypt', function (done) {
    // Prepare key, iv and plaintext
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv = forge.random.getBytesSync(12); // 96‑bit IV (recommended for GCM)
    const plaintext = 'Hello World! GCM test';

    // ---------- ENCRYPT ----------
    // Create a cipher and start it
    const cipher = forge.cipher.createCipher('AES-GCM', key);
    cipher.start({ iv: iv });

    // Feed the plaintext into the cipher
    cipher.update(forge.util.createBuffer(plaintext));

    // Finish the encryption – this generates the authentication tag
    const encryptSuccess = cipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Cipher should finish successfully');

    // Retrieve ciphertext and authentication tag
    const ciphertext = cipher.output.getBytes();          // encrypted data
    const tag = cipher.mode.tag.getBytes();               // GCM authentication tag

    // ---------- DECRYPT ----------
    // Create a decipher and start it with the same IV and the tag we just generated
    const decipher = forge.cipher.createDecipher('AES-GCM', key);
    decipher.start({ iv: iv, tag: tag });

    // Feed the ciphertext into the decipher
    decipher.update(forge.util.createBuffer(ciphertext));

    // Finish the decryption – this also verifies the tag
    const decryptSuccess = decipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decipher should finish successfully');

    // Get the decrypted plaintext
    const decrypted = decipher.output.getBytes();

    // Verify that the round‑trip succeeded
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});