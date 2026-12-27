let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional variable name

describe('test node_forge', function() {
    it('test node_forge.pki.decryptRsaPrivateKey', function(done) {
        // Generate a small RSA key pair (synchronous generation for simplicity)
        const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const privateKey = keypair.privateKey;
        const password = 'mySecretPassword';

        // Encrypt the private key to PEM format.
        // Explicitly specify a supported encryption algorithm (e.g., AES‑256-CBC).
        const encryptedPem = forge.pki.encryptRsaPrivateKey(
            privateKey,
            password,
            { algorithm: 'aes256' }   // <-- fix: provide a valid algorithm
        );

        // Decrypt the PEM back to a private key object
        const decryptedKey = forge.pki.decryptRsaPrivateKey(encryptedPem, password);

        // Verify that the decrypted key matches the original key
        assert.strictEqual(
            decryptedKey.n.toString(16),
            privateKey.n.toString(16),
            'Modulus (n) should match'
        );
        assert.strictEqual(
            decryptedKey.e.toString(16),
            privateKey.e.toString(16),
            'Public exponent (e) should match'
        );
        assert.strictEqual(
            decryptedKey.d.toString(16),
            privateKey.d.toString(16),
            'Private exponent (d) should match'
        );

        done();
    });
});