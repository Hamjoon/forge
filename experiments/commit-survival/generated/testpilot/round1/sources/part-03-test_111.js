let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'3DES-ECB\']', function(done) {
        // Ensure the algorithm is registered
        assert.ok(node_forge.cipher.algorithms['3DES-ECB'], '3DES-ECB algorithm should exist');

        // Fixed 24‑byte (192‑bit) key for 3DES
        const keyHex = '0123456789ABCDEFFEDCBA98765432100123456789ABCDEF';
        const key = node_forge.util.hexToBytes(keyHex);

        // Plaintext to encrypt (must be a multiple of block size for ECB without padding)
        const plaintext = 'OpenAIChatGPTTest!'; // 18 bytes
        // Pad manually to 8‑byte block size (3DES block size = 8)
        const blockSize = 8;
        const padLength = blockSize - (plaintext.length % blockSize);
        const paddedPlaintext = plaintext + String.fromCharCode(padLength).repeat(padLength);

        // Encrypt
        const encryptCipher = node_forge.cipher.createCipher('3DES-ECB', key);
        encryptCipher.start(); // ECB does not use an IV
        encryptCipher.update(node_forge.util.createBuffer(paddedPlaintext));
        const encryptSuccess = encryptCipher.finish();
        assert.ok(encryptSuccess, 'Encryption should succeed');
        const encrypted = encryptCipher.output.getBytes();

        // Decrypt
        const decryptCipher = node_forge.cipher.createDecipher('3DES-ECB', key);
        decryptCipher.start();
        decryptCipher.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decryptCipher.finish();
        assert.ok(decryptSuccess, 'Decryption should succeed');
        const decryptedPadded = decryptCipher.output.getBytes();

        // Remove padding
        const paddingByte = decryptedPadded.charCodeAt(decryptedPadded.length - 1);
        const decrypted = decryptedPadded.slice(0, -paddingByte);

        // Verify round‑trip
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

        done();
    });
});