let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.aes.createDecryptionCipher', function(done) {
    const forge = node_forge;

    // Prepare key, IV and plaintext
    const key = forge.random.getBytesSync(16); // 128‑bit key
    const iv = forge.random.getBytesSync(16); // 128‑bit IV for CBC
    const plaintext = 'Hello, world! This is a test.';

    // ---------- Encryption ----------
    const encryptCipher = forge.aes.createEncryptionCipher(key, 'CBC');
    encryptCipher.start(iv);
    encryptCipher.update(forge.util.createBuffer(plaintext));
    const encFinished = encryptCipher.finish();
    assert.ok(encFinished, 'Encryption should finish successfully');

    const encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    const decryptCipher = forge.aes.createDecryptionCipher(key, 'CBC');
    decryptCipher.start(iv);
    decryptCipher.update(forge.util.createBuffer(encryptedBytes));
    const decFinished = decryptCipher.finish();
    assert.ok(decFinished, 'Decryption should finish successfully');

    const decrypted = decryptCipher.output.toString();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original');

    done();
  });
});