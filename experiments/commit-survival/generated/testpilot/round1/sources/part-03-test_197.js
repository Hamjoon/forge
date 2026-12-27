let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use a more conventional name

describe('test node_forge', function() {
    it('test node_forge.pki.encryptedPrivateKeyToPem', function(done) {
        try {
            // Generate a small RSA key pair (fast for a unit test)
            const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

            // Convert the private key to a PrivateKeyInfo ASN.1 object
            const privateKeyInfo = forge.pki.privateKeyToAsn1(keypair.privateKey);

            // Encrypt the PrivateKeyInfo with a password
            const password = 'unit-test-pass';
            const encryptedInfo = forge.pki.encryptPrivateKeyInfo(
                privateKeyInfo,
                password,
                {
                    algorithm: 'aes256',
                    count: 5,          // low iteration count for speed in tests
                    saltSize: 8
                }
            );

            // Convert the EncryptedPrivateKeyInfo object to PEM
            const pem = forge.pki.encryptedPrivateKeyToPem(encryptedInfo);

            // Verify that the PEM string has the correct header/footer
            assert.ok(
                pem.startsWith('-----BEGIN ENCRYPTED PRIVATE KEY-----'),
                'PEM header missing'
            );
            assert.ok(
                pem.trim().endsWith('-----END ENCRYPTED PRIVATE KEY-----'),
                'PEM footer missing'
            );

            // Decrypt the encrypted info back to a PrivateKeyInfo object
            const decryptedInfo = forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);
            // Convert the decrypted PrivateKeyInfo back to a private key object
            const decryptedKey = forge.pki.privateKeyFromAsn1(decryptedInfo);

            // The original and decrypted keys should match (compare modulus and public exponent)
            assert.strictEqual(
                keypair.privateKey.n.toString(16),
                decryptedKey.n.toString(16),
                'Modulus does not match after encryption/decryption'
            );
            assert.strictEqual(
                keypair.privateKey.e.toString(16),
                decryptedKey.e.toString(16),
                'Public exponent does not match after encryption/decryption'
            );

            done();
        } catch (err) {
            done(err);
        }
    });
});