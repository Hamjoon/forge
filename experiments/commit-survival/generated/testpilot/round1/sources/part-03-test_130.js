let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.decrypt', function(done) {
        // generate a random 128‑bit key for AES‑ECB
        const key = node_forge.random.getBytesSync(16);
        const plaintext = 'Hello, world! ECB test';

        // ---------- encrypt with AES‑ECB ----------
        const encryptCipher = node_forge.cipher.createCipher('AES-ECB', key);
        encryptCipher.start(); // ECB has no IV
        encryptCipher.update(node_forge.util.createBuffer(plaintext));
        const encryptOk = encryptCipher.finish();
        assert.strictEqual(encryptOk, true, 'encryption should finish successfully');

        const encryptedBytes = encryptCipher.output.getBytes();

        // ---------- decrypt with AES‑ECB using the low‑level mode.decrypt ----------
        const decryptCipher = node_forge.cipher.createDecipher('AES-ECB', key);
        decryptCipher.start(); // ECB has no IV

        // The internal mode object implements the prototype we want to test.
        const mode = decryptCipher._mode; // eslint-disable-line no-underscore-dangle

        // Prepare input and output buffers for the low‑level decrypt call.
        const inputBuf = node_forge.util.createBuffer(encryptedBytes);
        const outputBuf = node_forge.util.createBuffer();

        // Call the prototype method directly.
        mode.decrypt(inputBuf, outputBuf, true);

        const decrypted = outputBuf.getBytes();

        // Verify that the decrypted text matches the original plaintext.
        assert.strictEqual(decrypted, plaintext, 'decrypted text should equal original plaintext');

        done();
    });
});