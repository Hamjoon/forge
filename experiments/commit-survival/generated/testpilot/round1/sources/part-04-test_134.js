let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.modes.ecb', function(done) {
        // Known AES‑128 ECB test vector
        const keyHex = '000102030405060708090a0b0c0d0e0f';
        const plaintextHex = '00112233445566778899aabbccddeeff';
        const expectedCipherHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

        const key = node_forge.util.hexToBytes(keyHex);
        const plaintext = node_forge.util.hexToBytes(plaintextHex);

        // ----- Encryption -----
        // Disable padding so we get the raw block output (the test vector is un‑padded)
        const encryptor = node_forge.cipher.createCipher('AES-ECB', key);
        encryptor.start({ padding: false });
        encryptor.update(node_forge.util.createBuffer(plaintext));
        encryptor.finish();

        const encryptedBytes = encryptor.output.getBytes();
        const encryptedHex = node_forge.util.bytesToHex(encryptedBytes);
        assert.strictEqual(
            encryptedHex,
            expectedCipherHex,
            'Encryption output should match the known ECB vector'
        );

        // ----- Decryption -----
        const decryptor = node_forge.cipher.createDecipher('AES-ECB', key);
        decryptor.start({ padding: false });
        decryptor.update(node_forge.util.createBuffer(encryptedBytes));
        const ok = decryptor.finish();
        assert.ok(ok, 'Decryption should finish successfully');

        const decryptedHex = node_forge.util.bytesToHex(decryptor.output.getBytes());
        assert.strictEqual(
            decryptedHex,
            plaintextHex,
            'Decrypted output should match the original plaintext'
        );

        done();
    });
});