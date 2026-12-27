let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ctr.prototype.start', function(done) {
        // Generate a random 128‑bit key and a random IV (block size = 16 bytes)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption (AES‑CTR) ----------
        const cipher = node_forge.cipher.createCipher('AES-CTR', key);
        // The start method under test – initialise with the IV
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = cipher.finish();
        assert.ok(encryptOk, 'Encryption should finish successfully');

        const encrypted = cipher.output.getBytes();

        // ---------- Decryption (AES‑CTR) ----------
        const decipher = node_forge.cipher.createDecipher('AES-CTR', key);
        // Initialise the decipher with the same IV
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptOk = decipher.finish();
        assert.ok(decryptOk, 'Decryption should finish successfully');

        const decrypted = decipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

        done();
    });
});