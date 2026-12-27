let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'AES-OFB\']', function(done) {
        // Verify that the algorithm constructor exists
        const Alg = node_forge.cipher.algorithms['AES-OFB'];
        assert.strictEqual(typeof Alg, 'function', 'AES-OFB algorithm should be a function');

        // Prepare key, IV and plaintext
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);
        const plaintext = 'The quick brown fox jumps over the lazy dog';

        // Encrypt using AES-OFB
        const cipher = node_forge.cipher.createCipher('AES-OFB', key);
        cipher.start({ iv: iv });
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt using AES-OFB
        const decipher = node_forge.cipher.createDecipher('AES-OFB', key);
        decipher.start({ iv: iv });
        decipher.update(node_forge.util.createBuffer(encrypted));
        decipher.finish();
        const decrypted = decipher.output.toString();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});