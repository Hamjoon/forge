let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.aes.createDecryptionCipher', function(done) {
    // Fixed key and IV for reproducibility (16 bytes each for AES-128)
    const key = node_forge.util.createBuffer('00112233445566778899aabbccddeeff', 'hex');
    const iv  = node_forge.util.createBuffer('0102030405060708090a0b0c0d0e0f10', 'hex');

    const plaintext = 'Hello, world! This is a test.';
    const plainBuffer = node_forge.util.createBuffer(plaintext, 'utf8');

    // Encrypt using the generic AES-CBC cipher
    const encryptCipher = node_forge.cipher.createCipher('AES-CBC', key);
    encryptCipher.start({ iv: iv });
    encryptCipher.update(plainBuffer);
    encryptCipher.finish();
    const encryptedBytes = encryptCipher.output.getBytes();

    // Decrypt using the function under test
    const decryptCipher = node_forge.aes.createDecryptionCipher(key, 'CBC');
    decryptCipher.start({ iv: iv });
    decryptCipher.update(node_forge.util.createBuffer(encryptedBytes));
    decryptCipher.finish();
    const decrypted = decryptCipher.output.toString();

    // Verify that decryption yields the original plaintext
    assert.strictEqual(decrypted, plaintext);
    done();
  });
});