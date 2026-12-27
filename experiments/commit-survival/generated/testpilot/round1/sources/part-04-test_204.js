let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.pki.encryptedPrivateKeyFromPem', function(done) {
        // Generate a small RSA key pair (fast for testing)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const password = 'testPassword123';

        // Encrypt the private key to a PEM string (PKCS#8 EncryptedPrivateKeyInfo)
        const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);

        // Convert the PEM back to an EncryptedPrivateKeyInfo object
        const encryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
        assert.ok(encryptedInfo, 'encryptedPrivateKeyFromPem should return an object');

        // Decrypt the EncryptedPrivateKeyInfo using the same password
        const privateKeyInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);
        assert.ok(privateKeyInfo, 'decryptPrivateKeyInfo should return a PrivateKeyInfo');

        // Convert the PrivateKeyInfo back to a private key object
        const decryptedKey = node_forge.pki.privateKeyFromAsn1(privateKeyInfo);
        assert.ok(decryptedKey, 'privateKeyFromAsn1 should return a private key');

        // Verify that the decrypted key matches the original key
        assert.strictEqual(decryptedKey.n.toString(16), keypair.privateKey.n.toString(16), 'Modulus should match');
        assert.strictEqual(decryptedKey.e.toString(16), keypair.privateKey.e.toString(16), 'Public exponent should match');
        assert.strictEqual(decryptedKey.d.toString(16), keypair.privateKey.d.toString(16), 'Private exponent should match');

        done();
    });
});