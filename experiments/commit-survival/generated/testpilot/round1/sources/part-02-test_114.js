let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-CTR\']', function(done) {
        // Create the DES-CTR algorithm instance
        const algEnc = node_forge.cipher.algorithms['DES-CTR']();
        const algDec = node_forge.cipher.algorithms['DES-CTR']();

        // DES key and IV (both 8 bytes)
        const keyBytes = '01234567'; // 8‑byte key
        const ivBytes  = '12345678'; // 8‑byte IV

        const key = node_forge.util.createBuffer(keyBytes);
        const iv  = node_forge.util.createBuffer(ivBytes);

        // Start encryption
        algEnc.start({key: key, iv: iv});
        const plaintext = 'Hello, World! DES-CTR test';
        const ptBuffer = node_forge.util.createBuffer(plaintext);
        const encryptedBuffer = algEnc.update(ptBuffer);
        algEnc.finish();

        // Capture encrypted data
        const encrypted = encryptedBuffer.getBytes();

        // Start decryption with the same key/IV
        algDec.start({key: key, iv: iv});
        const ctBuffer = node_forge.util.createBuffer(encrypted);
        const decryptedBuffer = algDec.update(ctBuffer);
        algDec.finish();

        // Retrieve decrypted text
        const decrypted = decryptedBuffer.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});