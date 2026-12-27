let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.start', function(done) {
        // Generate a random 128‑bit key for AES
        const key = node_forge.random.getBytesSync(16);

        // Plaintext to encrypt/decrypt
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- Encryption (AES‑ECB) ----------
        const cipher = node_forge.cipher.createCipher('AES-ECB', key);
        // ECB mode does not use an IV, so we start with an empty options object
        cipher.start({});
        cipher.update(node_forge.util.createBuffer(plaintext, 'utf8'));
        const encryptOk = cipher.finish();
        assert.ok(encryptOk, 'cipher.finish() should return true');

        // Get the encrypted bytes
        const encryptedBytes = cipher.output.getBytes();

        // ---------- Decryption (AES‑ECB) ----------
        const decipher = node_forge.cipher.createDecipher('AES-ECB', key);
        decipher.start({});
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptOk = decipher.finish();
        assert.ok(decryptOk, 'decipher.finish() should return true');

        // Convert decrypted bytes back to a UTF‑8 string
        const decrypted = node_forge.util.decodeUtf8(decipher.output.getBytes());

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal the original plaintext');

        done();
    });
});