let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.decryptRsaPrivateKey', function(done) {
        // Generate a small RSA key pair (synchronous for test speed)
        const keyPair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const originalPriv = keyPair.privateKey;

        // Password to protect the PEM
        const password = 'test-password';

        // Encrypt the private key to PEM with the password
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(originalPriv, password);

        // Decrypt the PEM back to a private key object
        const decryptedPriv = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);

        // Verify that the decrypted key matches the original key
        // Compare modulus (n) and public exponent (e)
        assert.ok(decryptedPriv.n.equals(originalPriv.n), 'Modulus does not match');
        assert.ok(decryptedPriv.e.equals(originalPriv.e), 'Public exponent does not match');

        done();
    });
});