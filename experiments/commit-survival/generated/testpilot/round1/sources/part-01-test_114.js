let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-OFB\']', function(done) {
        // Prepare key, IV and plaintext
        const key = '01234567'; // 8‑byte DES key
        const iv = '12345678';  // 8‑byte IV for OFB
        const plaintext = 'Hello, DES-OFB!';

        // Encrypt using DES-OFB
        const encryptor = node_forge.cipher.createCipher('DES-OFB', key);
        encryptor.start({ iv: iv });
        encryptor.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = encryptor.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');
        const encrypted = encryptor.output.getBytes();

        // Decrypt the ciphertext
        const decryptor = node_forge.cipher.createDecipher('DES-OFB', key);
        decryptor.start({ iv: iv });
        decryptor.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decryptor.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');
        const decrypted = decryptor.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');
        done();
    });
});