let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.encryptedPrivateKeyFromPem', function(done) {
        // generate a small RSA key pair (synchronous for simplicity)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const password = 'test‑password';

        // encrypt the private key to PEM format
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password, {
            algorithm: 'aes256'   // use a deterministic algorithm for the test
        });

        // Ensure the PEM looks like an encrypted private key
        assert.ok(/ENCRYPTED PRIVATE KEY/.test(encryptedPem), 'PEM should be encrypted');

        // Call the function under test
        const encryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);

        // Verify that the returned object is an ASN.1 structure with expected fields
        assert.ok(encryptedInfo, 'encryptedPrivateKeyFromPem should return a value');
        // The returned object should have an encryptionAlgorithm field (per forge's API)
        assert.ok(encryptedInfo.encryptionAlgorithm, 'Result should contain encryptionAlgorithm');

        // As an additional sanity check, decrypt the PEM using the high‑level API
        // and compare the modulus with the original key to ensure the PEM is valid.
        const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);
        assert.ok(decryptedKey, 'Decrypted key should be obtained');
        assert.strictEqual(
            decryptedKey.n.toString(16),
            keypair.privateKey.n.toString(16),
            'Decrypted key modulus should match original'
        );

        done();
    });
});