let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.cipher.algorithms[\'AES-CBC\']', function(done) {
        // Retrieve the AES-CBC algorithm constructor
        const aesCbcFactory = node_forge.cipher.algorithms['AES-CBC'];
        // Ensure the factory exists and is a function
        assert.strictEqual(typeof aesCbcFactory, 'function');

        // Create an instance of the algorithm
        const algo = aesCbcFactory();

        // Verify that the returned object has the expected properties
        assert.ok(algo, 'Algorithm instance should be truthy');
        assert.strictEqual(algo.name, 'AES-CBC', 'Algorithm name should be AES-CBC');
        assert.strictEqual(algo.mode, 'CBC', 'Algorithm mode should be CBC');

        // The algorithm should expose encrypt/decrypt methods (as per forge API)
        assert.strictEqual(typeof algo.encrypt, 'function', 'encrypt should be a function');
        assert.strictEqual(typeof algo.decrypt, 'function', 'decrypt should be a function');

        // Perform a simple encrypt/decrypt round‑trip to ensure functionality
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV
        const plaintext = 'Hello, Forge!';

        // Use the high‑level cipher API which internally uses the algorithm we just created
        const cipher = node_forge.cipher.createCipher('AES-CBC', key);
        cipher.start({iv: iv});
        cipher.update(node_forge.util.createBuffer(plaintext));
        cipher.finish();
        const encrypted = cipher.output.getBytes();

        const decipher = node_forge.cipher.createDecipher('AES-CBC', key);
        decipher.start({iv: iv});
        decipher.update(node_forge.util.createBuffer(encrypted));
        const result = decipher.finish();

        // Verify decryption succeeded and matches original plaintext
        assert.ok(result, 'Decryption should succeed');
        const decrypted = decipher.output.toString();
        assert.strictEqual(decrypted, plaintext, 'Decrypted text should match original plaintext');

        done();
    });
});