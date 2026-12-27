let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.cbc.prototype.start', function(done) {
        // generate a random 128‑bit key and a random IV (both 16 bytes for AES‑CBC)
        const key = node_forge.random.getBytesSync(16);
        const iv = node_forge.random.getBytesSync(16);

        // some deterministic plaintext for verification
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- ENCRYPT ----------
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        // start() is the method under test – we pass the IV here
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = cipher.finish();
        assert.strictEqual(encryptOk, true, 'Encryption should finish successfully');

        // encrypted data as raw bytes
        const encryptedBytes = cipher.output.getBytes();

        // ---------- DECRYPT ----------
        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        // start() again with the same IV for decryption
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encryptedBytes));
        const decryptOk = decipher.finish();
        assert.strictEqual(decryptOk, true, 'Decryption should finish successfully');

        // recovered plaintext
        const decrypted = decipher.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should equal original plaintext');

        done();
    });
});