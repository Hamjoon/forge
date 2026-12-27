let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'AES-CFB\']', function(done) {
        // Verify that the algorithm factory returns an object with expected properties
        const alg = node_forge.cipher.algorithms['AES-CFB']();
        assert.ok(alg, 'Algorithm object should be returned');
        assert.strictEqual(typeof alg.encrypt, 'function', 'Algorithm should have encrypt method');
        assert.strictEqual(typeof alg.decrypt, 'function', 'Algorithm should have decrypt method');
        // The algorithm name should match the key used in the registry
        assert.strictEqual(alg.name, 'AES-CFB', 'Algorithm name should be AES-CFB');

        // Perform a round‑trip encryption/decryption using the AES‑CFB cipher
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt
        const cipher = node_forge.cipher.createCipher('AES-CFB', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt
        const decipher = node_forge.cipher.createDecipher('AES-CFB', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        decipher.finish();
        const decrypted = decipher.output.toString();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});