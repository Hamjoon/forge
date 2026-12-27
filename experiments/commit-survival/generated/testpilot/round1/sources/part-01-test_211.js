let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.encryptRsaPrivateKey', function(done) {
        // Generate a small RSA key pair (512‑bit is enough for a quick test)
        node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function(err, keypair) {
            if (err) return done(err);

            const password = 'testPassword123!';

            // Encrypt the private key with a password
            const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);

            // Basic sanity checks on the PEM output
            assert.strictEqual(typeof encryptedPem, 'string');
            // The PEM should contain an encrypted‑key header
            assert.ok(
                encryptedPem.includes('ENCRYPTED PRIVATE KEY') ||
                encryptedPem.includes('BEGIN RSA PRIVATE KEY')
            );

            // Decrypt the PEM back to a private key object
            const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);
            assert.ok(decryptedKey, 'Decryption returned a key');

            // Verify that the decrypted key matches the original key
            assert.strictEqual(
                decryptedKey.n.toString(16),
                keypair.privateKey.n.toString(16),
                'Modulus (n) should match'
            );
            assert.strictEqual(
                decryptedKey.d.toString(16),
                keypair.privateKey.d.toString(16),
                'Private exponent (d) should match'
            );

            done();
        });
    });
});