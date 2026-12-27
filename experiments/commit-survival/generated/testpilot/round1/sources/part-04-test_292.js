let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.des.startEncrypting', function(done) {
        // Helper to convert string to a Forge buffer
        function strToBuffer(str) {
            return node_forge.util.createBuffer(node_forge.util.encodeUtf8(str));
        }

        // Helper to convert a Forge buffer to string
        function bufferToStr(buf) {
            return node_forge.util.decodeUtf8(buf.getBytes());
        }

        // Test data
        const key = node_forge.util.createBuffer('01234567'); // 8‑byte DES key
        const iv = node_forge.util.createBuffer('12345678'); // 8‑byte IV for CBC

        // For ECB mode the IV is ignored, but node‑forge still validates its length.
        // Provide a dummy 8‑byte buffer to satisfy the length check.
        const dummyIv = node_forge.util.createBuffer('00000000');

        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // ---------- CBC mode (iv provided) ----------
        // Encrypt
        const encryptCipherCBC = node_forge.des.startEncrypting(key, iv, 'raw', 'CBC');
        encryptCipherCBC.update(strToBuffer(plaintext));
        const encryptFinishedCBC = encryptCipherCBC.finish();
        assert.strictEqual(encryptFinishedCBC, true, 'CBC encryption should finish successfully');
        const encryptedCBC = encryptCipherCBC.output.getBytes();

        // Decrypt
        const decryptCipherCBC = node_forge.des.startDecrypting(key, iv, 'raw', 'CBC');
        decryptCipherCBC.update(node_forge.util.createBuffer(encryptedCBC));
        const decryptFinishedCBC = decryptCipherCBC.finish();
        assert.strictEqual(decryptFinishedCBC, true, 'CBC decryption should finish successfully');
        const decryptedCBC = bufferToStr(decryptCipherCBC.output);
        assert.strictEqual(decryptedCBC, plaintext, 'CBC round‑trip should preserve plaintext');

        // ---------- ECB mode (iv null) ----------
        // Encrypt
        const encryptCipherECB = node_forge.des.startEncrypting(key, dummyIv, 'raw', 'ECB');
        encryptCipherECB.update(strToBuffer(plaintext));
        const encryptFinishedECB = encryptCipherECB.finish();
        assert.strictEqual(encryptFinishedECB, true, 'ECB encryption should finish successfully');
        const encryptedECB = encryptCipherECB.output.getBytes();

        // Decrypt
        const decryptCipherECB = node_forge.des.startDecrypting(key, dummyIv, 'raw', 'ECB');
        decryptCipherECB.update(node_forge.util.createBuffer(encryptedECB));
        const decryptFinishedECB = decryptCipherECB.finish();
        assert.strictEqual(decryptFinishedECB, true, 'ECB decryption should finish successfully');
        const decryptedECB = bufferToStr(decryptCipherECB.output);
        assert.strictEqual(decryptedECB, plaintext, 'ECB round‑trip should preserve plaintext');

        done();
    });
});