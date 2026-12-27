let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.cipher.createCipher', function(done) {
    // Prepare key, IV and plaintext
    const key = node_forge.random.getBytesSync(16); // 128‑bit key
    const iv = node_forge.random.getBytesSync(16); // 128‑bit IV for CBC
    const plaintext = 'The quick brown fox jumps over the lazy dog';

    // Encrypt using AES-CBC
    const cipher = node_forge.cipher.createCipher('AES-CBC', key);
    cipher.start({ iv: iv });
    cipher.update(node_forge.util.createBuffer(plaintext));
    const encryptSuccess = cipher.finish();
    assert.strictEqual(encryptSuccess, true, 'Encryption should finish successfully');
    const encrypted = cipher.output.getBytes();

    // Decrypt the ciphertext
    const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv: iv });
    decipher.update(node_forge.util.createBuffer(encrypted));
    const decryptSuccess = decipher.finish();
    assert.strictEqual(decryptSuccess, true, 'Decryption should finish successfully');

    const decrypted = decipher.output.getBytes();
    // Verify that decrypted text matches the original plaintext
    assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

    done();
  });
});