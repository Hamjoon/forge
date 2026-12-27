let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.createCipher', function(done) {
        // Prepare a deterministic key and IV for reproducibility
        const key = node_forge.util.createBuffer('0123456789abcdef'); // 16‑byte key for AES‑128
        const iv  = node_forge.util.createBuffer('fedcba9876543210'); // 16‑byte IV

        // Plaintext to encrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---- Encryption ----
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({iv: iv});
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptFinished = cipher.finish();
        assert.ok(encryptFinished, 'Cipher should finish successfully');

        const encryptedBytes = cipher.output.getBytes();

        // ---- Decryption ----
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({iv: iv});
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptFinished = decipher.finish();
        assert.ok(decryptFinished, 'Decipher should finish successfully');

        const decrypted = decipher.output.toString();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

        done();
    });
});