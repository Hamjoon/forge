let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'AES-CFB\']', function(done) {
        try {
            // Fixed key (16 bytes = 128 bits) and IV (16 bytes)
            const keyHex = '00112233445566778899aabbccddeeff';
            const ivHex  = '0102030405060708090a0b0c0d0e0f10';
            const key = node_forge.util.createBuffer(node_forge.util.hexToBytes(keyHex));
            const iv  = node_forge.util.createBuffer(node_forge.util.hexToBytes(ivHex));

            // Plaintext to encrypt
            const plaintext = 'Hello, World!';

            // Encrypt using AES-CFB
            const cipher = node_forge.cipher.createCipher('AES-CFB', key);
            cipher.start({iv: iv});
            cipher.update(node_forge.util.createBuffer(plaintext));
            const encryptSuccess = cipher.finish();
            assert.strictEqual(encryptSuccess, true, 'Encryption should succeed');

            const encryptedBytes = cipher.output.getBytes();

            // Decrypt using AES-CFB
            const decipher = node_forge.cipher.createDecipher('AES-CFB', key);
            decipher.start({iv: iv});
            decipher.update(node_forge.util.createBuffer(encryptedBytes));
            const decryptSuccess = decipher.finish();
            assert.strictEqual(decryptSuccess, true, 'Decryption should succeed');

            const decrypted = decipher.output.getBytes();

            // Verify that decrypted text matches the original plaintext
            assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

            // Additionally, verify that the algorithm constructor exists and returns an object
            const algo = node_forge.cipher.algorithms['AES-CFB']();
            assert.ok(algo, 'Algorithm object should be defined');
            assert.strictEqual(typeof algo.encrypt, 'function', 'Algorithm should have an encrypt function');
            assert.strictEqual(typeof algo.decrypt, 'function', 'Algorithm should have a decrypt function');

            done();
        } catch (err) {
            done(err);
        }
    });
});