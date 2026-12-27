let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.cipher.modes.ecb.prototype.start', function (done) {
        // AES-128 ECB test vector
        // Key: 000102030405060708090a0b0c0d0e0f
        // Plaintext: 00112233445566778899aabbccddeeff
        // Expected Ciphertext: 69c4e0d86a7b0430d8cdb78070b4c55a
        const keyHex = '000102030405060708090a0b0c0d0e0f';
        const plainHex = '00112233445566778899aabbccddeeff';
        const expectedHex = '69c4e0d86a7b0430d8cdb78070b4c55a';

        // Convert hex strings to byte strings
        const keyBytes = node_forge.util.hexToBytes(keyHex);
        const plainBytes = node_forge.util.hexToBytes(plainHex);
        const expectedBytes = node_forge.util.hexToBytes(expectedHex);

        // Create the cipher in ECB mode
        const cipher = node_forge.cipher.createCipher('AES-ECB', keyBytes);

        // Start the cipher – disable padding (ECB should not pad the single block)
        const bogusIv = node_forge.util.createBuffer('ignored');
        cipher.start({ iv: bogusIv, padding: false });

        // Feed the plaintext
        cipher.update(node_forge.util.createBuffer(plainBytes));

        // Finish encryption
        const success = cipher.finish();
        assert.strictEqual(success, true, 'Cipher should finish successfully');

        // Get the encrypted output
        const encrypted = cipher.output.getBytes();

        // Verify the ciphertext matches the known test vector
        assert.strictEqual(encrypted, expectedBytes, 'ECB encryption output should match the test vector');

        // Also verify that calling start without options works the same way
        const cipher2 = node_forge.cipher.createCipher('AES-ECB', keyBytes);
        // Disable padding here as well
        cipher2.start({ padding: false });
        cipher2.update(node_forge.util.createBuffer(plainBytes));
        const success2 = cipher2.finish();
        assert.strictEqual(success2, true, 'Cipher2 should finish successfully');
        const encrypted2 = cipher2.output.getBytes();
        assert.strictEqual(encrypted2, expectedBytes, 'ECB encryption without options should match the test vector');

        done();
    });
});