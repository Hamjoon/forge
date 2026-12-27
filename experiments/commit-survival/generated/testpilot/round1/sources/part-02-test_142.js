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

        // Plaintext must be a multiple of the block size (16 bytes for AES)
        // "Hello World!1234" is exactly 16 characters → 16 bytes
        const plaintext = forge.util.createBuffer('Hello World!1234');

        // Helper to clone a ByteStringBuffer (for Forge versions that lack .clone())
        const cloneBuffer = (buf) => forge.util.createBuffer(buf.getBytes());

        // ----- Encryption -----
        const encryptCipher = forge.cipher.createCipher('AES-CBC', key);
        encryptCipher.start({ iv: cloneBuffer(iv) });
        encryptCipher.update(plaintext);
        const encryptSuccess = encryptCipher.finish();
        assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

        const ciphertext = encryptCipher.output;

        // ----- Decryption -----
        const decryptCipher = forge.cipher.createDecipher('AES-CBC', key);
        decryptCipher.start({ iv: cloneBuffer(iv) });
        decryptCipher.update(ciphertext);
        const decryptSuccess = decryptCipher.finish();
        assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

        const decrypted = decryptCipher.output;

        // Verify that the decrypted data matches the original plaintext
        assert.strictEqual(
            decrypted.getBytes(),
            plaintext.getBytes(),
            'Decrypted text should equal the original plaintext'
        );

        done();
    });
});