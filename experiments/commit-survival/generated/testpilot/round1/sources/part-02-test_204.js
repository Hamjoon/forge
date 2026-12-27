let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.decryptRsaPrivateKey', function(done) {
        // generate a small RSA key pair (fast for tests)
        const keyPair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // -----------------------------------------------------------------
        // 1. Encrypt the private key with a password (legacy OpenSSL format)
        // -----------------------------------------------------------------
        const password = 'correct‑horse‑battery‑staple';
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(
            keyPair.privateKey,
            password,
            {legacy: true}
        );

        // Decrypt with the correct password
        const decryptedKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, password);
        assert.ok(decryptedKey, 'Decryption should succeed with the correct password');
        // Verify that the key material matches the original
        assert.strictEqual(decryptedKey.n.toString(16), keyPair.privateKey.n.toString(16), 'Modulus should match');
        assert.strictEqual(decryptedKey.e.toString(16), keyPair.privateKey.e.toString(16), 'Public exponent should match');

        // Decrypt with an incorrect password – should return null
        const wrongPasswordKey = node_forge.pki.decryptRsaPrivateKey(encryptedPem, 'wrong‑password');
        assert.strictEqual(wrongPasswordKey, null, 'Decryption with wrong password should return null');

        // -----------------------------------------------------------------
        // 2. Decrypt an unencrypted PEM (should succeed regardless of password)
        // -----------------------------------------------------------------
        const plainPem = node_forge.pki.privateKeyToPem(keyPair.privateKey);
        const plainDecrypted = node_forge.pki.decryptRsaPrivateKey(plainPem, 'any‑password');
        assert.ok(plainDecrypted, 'Decryption of an unencrypted PEM should succeed');
        assert.strictEqual(plainDecrypted.n.toString(16), keyPair.privateKey.n.toString(16), 'Modulus should match for plain PEM');
        assert.strictEqual(plainDecrypted.e.toString(16), keyPair.privateKey.e.toString(16), 'Public exponent should match for plain PEM');

        done();
    });
});