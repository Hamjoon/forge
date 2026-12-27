let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.rc2.createEncryptionCipher', function(done) {
    // generate a random key (16 bytes) and IV (8 bytes)
    const key = node_forge.random.getBytesSync(16);
    const iv = node_forge.random.getBytesSync(8);

    // plaintext to encrypt
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---- Encryption ---------------------------------------------------------
    // create an RC2 encryption cipher with a 128‑bit effective key size
    const encryptCipher = node_forge.rc2.createEncryptionCipher(key, 128);
    encryptCipher.start(iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    const encFinished = encryptCipher.finish();
    assert.ok(encFinished, 'encryption should finish successfully');

    // encrypted data as raw bytes
    const encryptedBytes = encryptCipher.output.getBytes();

    // ---- Decryption ---------------------------------------------------------
    // create a matching RC2 decryption cipher
    const decryptCipher = node_forge.rc2.createDecryptionCipher(key, 128);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    const decFinished = decryptCipher.finish();
    assert.ok(decFinished, 'decryption should finish successfully');

    // decrypted data as raw bytes
    const decrypted = decryptCipher.output.getBytes();

    // Verify that the decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

    done();
  });
});