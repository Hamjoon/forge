let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'3DES-ECB\']', function(done) {
        // Retrieve the low‑level 3DES‑ECB algorithm constructor
        const algFactory = node_forge.cipher.algorithms['3DES-ECB'];
        assert.ok(typeof algFactory === 'function', 'Algorithm factory should be a function');

        // Create an instance of the algorithm
        const algorithm = algFactory();
        assert.ok(algorithm && typeof algorithm.encrypt === 'function' && typeof algorithm.decrypt === 'function',
                  'Algorithm instance should expose encrypt/decrypt methods');

        // Test vector (24‑byte key, 8‑byte block)
        const keyHex = '0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF';
        const plaintextHex = '0001020304050607';
        const keyBytes = node_forge.util.hexToBytes(keyHex);
        const plaintextBytes = node_forge.util.hexToBytes(plaintextHex);

        // Encrypt using the low‑level algorithm
        const ciphertextAlg = algorithm.encrypt(plaintextBytes, keyBytes);

        // Encrypt using the high‑level API for the same data
        const cipher = node_forge.cipher.createCipher('3DES-ECB');
        cipher.start({iv: ''}); // ECB mode does not use an IV
        cipher.update(node_forge.util.createBuffer(plaintextBytes));
        cipher.finish();
        const ciphertextHigh = cipher.output.getBytes();

        // The two ciphertexts must match
        assert.strictEqual(ciphertextAlg, ciphertextHigh, 'Low‑level and high‑level encryption results should be identical');

        done();
    });
});