let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.encrypt', function(done) {
        // Prepare a 128‑bit key and plaintext (hex strings)
        const keyHex = '00112233445566778899aabbccddeeff';
        const plainHex = '00112233445566778899aabbccddeeff';

        // Create buffers for key and plaintext
        const key = node_forge.util.createBuffer(keyHex, 'hex');
        const plaintext = node_forge.util.createBuffer(plainHex, 'hex');

        // ---- Expected ciphertext using the high‑level API ----
        const cipher = node_forge.cipher.createCipher('AES-ECB', key);
        cipher.start();                     // ECB does not use an IV
        cipher.update(plaintext);
        cipher.finish();
        const expectedCiphertext = cipher.output.getBytes();

        // ---- Test the low‑level ECB encrypt method directly ----
        const cipherLow = node_forge.cipher.createCipher('AES-ECB', key);
        cipherLow.start();

        // Fresh input buffer (must be a new buffer because the high‑level call consumed it)
        const input = node_forge.util.createBuffer(plainHex, 'hex');
        const output = node_forge.util.createBuffer();

        // Call the internal encrypt method
        const result = cipherLow.mode.encrypt(input, output, true);

        // Verify that encrypt reported success
        assert.strictEqual(result, true, 'encrypt should return true');

        // Verify that the ciphertext matches the high‑level result
        const actualCiphertext = output.getBytes();
        assert.strictEqual(actualCiphertext, expectedCiphertext, 'ciphertext from low‑level encrypt should match high‑level encrypt');

        done();
    });
});