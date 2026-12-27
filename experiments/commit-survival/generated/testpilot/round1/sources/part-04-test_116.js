let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'DES-CFB\']', function(done) {
        // Verify that the algorithm constructor exists and returns an object with encrypt/decrypt functions
        const algo = node_forge.cipher.algorithms['DES-CFB']();
        assert.ok(algo, 'Algorithm object should be truthy');
        assert.equal(typeof algo.encrypt, 'function', 'Algorithm should have an encrypt function');
        assert.equal(typeof algo.decrypt, 'function', 'Algorithm should have a decrypt function');

        // Perform a simple encrypt/decrypt round‑trip using the high‑level API
        const key = node_forge.random.getBytesSync(8); // DES key (8 bytes)
        const iv = node_forge.random.getBytesSync(8);  // IV (8 bytes)

        const plaintext = 'Hello World!';

        // Encrypt
        const cipher = node_forge.cipher.createCipher('DES-CFB', key);
        cipher.start({iv: iv});
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        // Decrypt
        const decipher = node_forge.cipher.createDecipher('DES-CFB', key);
        decipher.start({iv: iv});
        decipher.update(node_forge.util.createBuffer(encrypted));
        decipher.finish();
        const decrypted = decipher.output.getBytes();

        // Verify that decryption yields the original plaintext
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match the original plaintext');

        done();
    });
});