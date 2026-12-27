let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.cipher.algorithms[\'AES-CTR\']', function(done) {
        // Retrieve the AES-CTR algorithm object
        const alg = node_forge.cipher.algorithms['AES-CTR']();

        // Verify that the returned object has the expected properties
        assert.strictEqual(alg.name, 'AES-CTR');
        // `alg.mode` is an object (the CTR mode implementation), so check its name
        assert.strictEqual(alg.mode.name, 'CTR');

        // Prepare key, IV and plaintext for a round‑trip test
        const key = node_forge.random.getBytesSync(16); // 128‑bit key
        const iv = node_forge.random.getBytesSync(16);  // 128‑bit IV (CTR uses block‑size IV)
        const plaintext = 'Hello, world! This is a test.';

        // ----- Encryption -----
        const encryptor = node_forge.cipher.createCipher('AES-CTR', key);
        encryptor.start({ iv: iv });
        encryptor.update(node_forge.util.createBuffer(plaintext));
        const encFinished = encryptor.finish();
        assert.ok(encFinished, 'Encryption should finish successfully');
        const ciphertext = encryptor.output.getBytes();

        // ----- Decryption -----
        const decryptor = node_forge.cipher.createDecipher('AES-CTR', key);
        decryptor.start({ iv: iv });
        decryptor.update(node_forge.util.createBuffer(ciphertext));
        const decFinished = decryptor.finish();
        assert.ok(decFinished, 'Decryption should finish successfully');
        const decrypted = decryptor.output.getBytes();

        // Verify that the decrypted text matches the original plaintext
        assert.strictEqual(decrypted, plaintext);

        done();
    });
});