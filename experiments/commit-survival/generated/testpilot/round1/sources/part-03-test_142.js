let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.modes.cfb.prototype.decrypt', function(done) {
        // Prepare key, IV and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption (CFB mode) ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-CFB', key);
        encryptCipher.start({iv: iv});
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = encryptCipher.finish();
        assert.strictEqual(encryptFinished, true, 'Encryption should finish successfully');
        const ciphertext = encryptCipher.output.getBytes();

        // ---------- Decryption (CFB mode) ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-CFB', key);
        decryptCipher.start({iv: iv});
        decryptCipher.update(node_forge.util.createBuffer(ciphertext));
        const decryptFinished = decryptCipher.finish();
        assert.strictEqual(decryptFinished, true, 'Decryption should finish successfully');
        const decrypted = decryptCipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        // Directly ensure the underlying decrypt method exists and is a function
        const mode = decryptCipher.mode; // should be an instance of CFB mode
        assert.strictEqual(typeof mode.decrypt, 'function', 'CFB mode should expose a decrypt function');

        done();
    });
});