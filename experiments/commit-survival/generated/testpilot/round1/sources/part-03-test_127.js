let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb.prototype.decrypt', function(done) {
        // ----- Test 1: insufficient input returns true and does nothing -----
        const smallInput = node_forge.util.createBuffer('1234'); // 4 bytes < blockSize (16)
        const smallOutput = node_forge.util.createBuffer();
        // Use a dummy cipher object just to get the ECB mode instance
        const dummyCipher = node_forge.cipher.createDecipher('AES-ECB', node_forge.util.createBuffer(''.padEnd(16, '\0')));
        dummyCipher.start();
        const ret = dummyCipher.mode.decrypt(smallInput, smallOutput, false);
        assert.strictEqual(ret, true, 'decrypt should return true for insufficient input');
        assert.strictEqual(smallOutput.length(), 0, 'output should remain empty for insufficient input');

        // ----- Test 2: proper encryption/decryption round‑trip -----
        // Generate a random 16‑byte key
        const key = node_forge.random.getBytesSync(16);
        // Plaintext exactly one block (16 bytes)
        const plaintextBytes = '0123456789abcdef'; // 16 ASCII chars = 16 bytes
        const plaintext = node_forge.util.createBuffer(plaintextBytes);

        // Encrypt the plaintext using AES‑ECB
        const encryptor = node_forge.cipher.createCipher('AES-ECB', key);
        encryptor.start();
        encryptor.update(plaintext);
        encryptor.finish();
        const encryptedBytes = encryptor.output.getBytes(); // raw ciphertext

        // Prepare buffers for decryption
        const decryptInput = node_forge.util.createBuffer(encryptedBytes);
        const decryptOutput = node_forge.util.createBuffer();

        // Decrypt using the ECB mode's prototype method directly
        const decipher = node_forge.cipher.createDecipher('AES-ECB', key);
        decipher.start(); // sets up decipher.mode.cipher internally
        decipher.mode.decrypt(decryptInput, decryptOutput, true);

        // Verify that the decrypted output matches the original plaintext
        const decryptedBytes = decryptOutput.getBytes();
        assert.strictEqual(decryptedBytes, plaintextBytes, 'decrypted data should equal original plaintext');

        done();
    });
});