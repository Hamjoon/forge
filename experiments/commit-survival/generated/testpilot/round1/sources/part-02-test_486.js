let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.rc2.createDecryptionCipher', function(done) {
    // Fixed key and IV for reproducibility
    var key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    var iv = node_forge.util.createBuffer('0102030405060708', 'hex');

    // Plaintext to encrypt/decrypt
    var plaintext = 'The quick brown fox jumps over the lazy dog';

    // ---------- Encryption ----------
    var encryptCipher = node_forge.rc2.createEncryptionCipher(key);
    encryptCipher.start(iv);
    encryptCipher.update(node_forge.util.createBuffer(plaintext));
    encryptCipher.finish();

    // Capture the encrypted bytes
    var encryptedBytes = encryptCipher.output.getBytes();

    // ---------- Decryption ----------
    var decryptCipher = node_forge.rc2.createDecryptionCipher(key);
    decryptCipher.start(iv);
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    var finished = decryptCipher.finish();

    // Verify decryption succeeded and output matches original plaintext
    assert.ok(finished, 'Decryption should finish successfully');
    var decrypted = decryptCipher.output.getBytes();
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});