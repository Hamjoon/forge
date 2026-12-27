let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.BlockCipher.prototype.update', function(done) {
        // Fixed 128‑bit key and IV (hex strings)
        const keyHex = '000102030405060708090a0b0c0d0e0f';
        const ivHex  = '0f0e0d0c0b0a09080706050403020100';

        // Convert hex strings to raw byte strings (node‑forge works with raw strings)
        const key = forge.util.hexToBytes(keyHex);
        const iv  = forge.util.hexToBytes(ivHex);

        // Plain‑text to encrypt
        const plaintext = 'Hello World!';

        // ---- Encryption using the public API (which internally calls BlockCipher.update) ----
        const encryptor = forge.cipher.createCipher('AES-CBC', key);
        encryptor.start({ iv: iv });
        // feed the whole plaintext in one call to update
        encryptor.update(forge.util.createBuffer(plaintext));
        const encFinished = encryptor.finish();
        assert.ok(encFinished, 'Encryption should finish successfully');

        const ciphertext = encryptor.output.getBytes();

        // ---- Decryption to verify that the ciphertext is correct ----
        const decryptor = forge.cipher.createDecipher('AES-CBC', key);
        decryptor.start({ iv: iv });
        decryptor.update(forge.util.createBuffer(ciphertext));
        const decFinished = decryptor.finish();
        assert.ok(decFinished, 'Decryption should finish successfully');

        const decrypted = decryptor.output.getBytes();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});