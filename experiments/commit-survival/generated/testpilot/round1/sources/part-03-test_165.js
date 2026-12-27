let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.aes.startDecrypting', function(done) {
        // Prepare a 128‑bit key and a 128‑bit IV.
        const key = node_forge.util.createBuffer(
            node_forge.util.hexToBytes('00112233445566778899aabbccddeeff')
        );
        const iv = node_forge.util.createBuffer(
            node_forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10')
        );

        // Plaintext must be a multiple of the block size (16 bytes for AES).
        const plaintext = node_forge.util.createBuffer('0123456789abcdef'); // 16 bytes

        // Encrypt the block using the low‑level AES API.
        const encrypted = node_forge.util.createBuffer();
        const encrypt = node_forge.aes.startEncrypting(key, iv, encrypted, 'CBC');
        encrypt(plaintext.getBytes());

        // Decrypt the block using the function under test.
        const decrypted = node_forge.util.createBuffer();
        const decrypt = node_forge.aes.startDecrypting(key, iv, decrypted, 'CBC');
        decrypt(encrypted.getBytes());

        // Verify that decryption yields the original plaintext.
        assert.strictEqual(decrypted.getBytes(), plaintext.getBytes());
        done();
    });
});