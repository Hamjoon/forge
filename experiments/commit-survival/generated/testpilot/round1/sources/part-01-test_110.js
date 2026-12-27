let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'AES-GCM\']', function(done) {
        // Obtain the AES‑GCM algorithm implementation
        const algo = node_forge.cipher.algorithms['AES-GCM']();
        assert.ok(algo, 'Algorithm object should be created');
        assert.equal(typeof algo.encrypt, 'function', 'encrypt should be a function');
        assert.equal(typeof algo.decrypt, 'function', 'decrypt should be a function');

        // Prepare test data
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(12);  // 96‑bit IV (recommended)
        const plaintext = 'The quick brown fox jumps over the lazy dog';
        const additionalData = 'header-data';
        const tagLength = 128; // bits

        // Encrypt using the low‑level algorithm API
        const enc = algo.encrypt(key, iv, plaintext, additionalData, tagLength);
        assert.ok(enc, 'Encryption result should be an object');
        assert.ok(enc.output, 'Encryption result should contain output');
        assert.ok(enc.tag, 'Encryption result should contain authentication tag');

        // Decrypt and verify the plaintext matches
        const dec = algo.decrypt(key, iv, enc.output, enc.tag, additionalData);
        assert.strictEqual(dec, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});