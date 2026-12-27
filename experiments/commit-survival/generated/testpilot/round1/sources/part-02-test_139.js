let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.modes.ecb.prototype.encrypt', function(done) {
        // AES-128 ECB test vector:
        // Key = 16 bytes of 0x00
        // Plaintext = 16 bytes of 0x00
        // Ciphertext = 66e94bd4ef8a2c3b884cfa59ca342b2e
        const key = '\x00'.repeat(16);
        const plaintext = '\x00'.repeat(16);
        const expectedCipherHex = '66e94bd4ef8a2c3b884cfa59ca342b2e';
        const expectedCipher = node_forge.util.hexToBytes(expectedCipherHex);

        // Create an AES-ECB cipher
        const cipher = node_forge.cipher.createCipher('AES-ECB', key);
        // ECB mode does not use an IV and we must disable padding
        // (node‑forge pads with PKCS#7 by default, which would add an extra block)
        cipher.start({padding: false});
        // Feed the plaintext
        cipher.update(node_forge.util.createBuffer(plaintext));
        // Finish encryption
        const success = cipher.finish();
        assert.strictEqual(success, true, 'Cipher finish should return true');

        // Get the encrypted output as a binary string
        const encrypted = cipher.output.getBytes();

        // Verify the ciphertext matches the known test vector
        assert.strictEqual(encrypted, expectedCipher,
            'Encrypted output does not match expected ECB ciphertext');

        done();
    });
});