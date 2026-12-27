let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cbc', function(done) {
        // Use AES-CBC which internally relies on node_forge.cipher.modes.cbc
        const forge = node_forge;

        // 16‑byte key for AES‑128
        const key = forge.util.createBuffer('0123456789abcdef');
        // 16‑byte IV
        const iv = forge.util.createBuffer('abcdef9876543210');

        // Plaintext length must be a multiple of the block size (16 bytes for AES)
        const plaintext = forge.util.createBuffer('Hello World!123'); // 16 bytes

        // ----- Encryption -----
        const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
        encryptCipher.start({ iv: iv.clone() });
        encryptCipher.update(plaintext);
        const encryptSuccess = encryptCipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

        const ciphertext = encryptCipher.output;

        // ----- Decryption -----
        const decryptCipher = forge.cipher.createDecipher('AES-CBC', key);
        decryptCipher.start({ iv: iv.clone() });
        decryptCipher.update(ciphertext);
        const decryptSuccess = decryptCipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

        const decrypted = decryptCipher.output;

        // Verify that the decrypted data matches the original plaintext
        assert.strictEqual(decrypted.getBytes(), plaintext.getBytes(),
            'Decrypted text should equal the original plaintext');

        done();
    });
});