let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-ECB\']', function(done) {
        // Verify the algorithm constructor exists
        assert.strictEqual(typeof node_forge.cipher.algorithms['DES-ECB'], 'function');

        // DES key must be exactly 8 bytes
        const key = node_forge.util.createBuffer('12345678');

        // Sample plaintext (any length; node-forge will apply PKCS#7 padding)
        const plaintext = 'HelloWorld!';

        // ----- Encryption -----
        const encryptor = node_forge.cipher.createCipher('DES-ECB', key);
        encryptor.start();
        encryptor.update(node_forge.util.createBuffer(plaintext));
        encryptor.finish();
        const encrypted = encryptor.output.getBytes();

        // ----- Decryption -----
        const decryptor = node_forge.cipher.createDecipher('DES-ECB', key);
        decryptor.start();
        decryptor.update(node_forge.util.createBuffer(encrypted));
        decryptor.finish();
        const decrypted = decryptor.output.getBytes();

        // The decrypted text should match the original plaintext
        assert.strictEqual(decrypted, plaintext);
        done();
    });
});