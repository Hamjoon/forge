let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'AES-CTR\']', function(done) {
        // Verify that the AES-CTR algorithm factory exists and returns an object
        const algFactory = node_forge.cipher.algorithms['AES-CTR'];
        assert.strictEqual(typeof algFactory, 'function');

        // NOTE: the factory expects the key as an argument. Supplying the key
        // ensures the returned object contains the encrypt/decrypt methods.
        const keyBytes = node_forge.util.hexToBytes('00112233445566778899aabbccddeeff');
        const alg = algFactory(keyBytes);
        assert.ok(typeof alg.encrypt === 'function');
        assert.ok(typeof alg.decrypt === 'function');

        // Fixed IV for deterministic testing
        const ivBytes  = node_forge.util.hexToBytes('0102030405060708090a0b0c0d0e0f10');

        // Sample plaintext
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt using AES-CTR
        const cipher = node_forge.cipher.createCipher('AES-CTR', keyBytes);
        cipher.start({ iv: ivBytes });
        cipher.update(node_forge.util.createBuffer(plaintext));
        const encryptSuccess = cipher.finish();
        assert.ok(encryptSuccess);
        const encrypted = cipher.output.getBytes();

        // Decrypt using AES-CTR
        const decipher = node_forge.cipher.createDecipher('AES-CTR', keyBytes);
        decipher.start({ iv: ivBytes });
        decipher.update(node_forge.util.createBuffer(encrypted));
        const decryptSuccess = decipher.finish();
        assert.ok(decryptSuccess);
        const decrypted = decipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});