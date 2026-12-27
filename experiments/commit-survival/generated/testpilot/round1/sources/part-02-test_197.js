let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.decryptPrivateKeyInfo', function(done) {
        // generate a small RSA key pair (synchronous style using a callback)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // Convert the private key to a PrivateKeyInfo ASN.1 object
            const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

            // Encrypt the PrivateKeyInfo with a password
            const password = 'testpassword';
            const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
                algorithm: 'aes256'   // use a known algorithm
            });

            // Decrypt the encrypted PrivateKeyInfo
            const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);

            // Convert the decrypted ASN.1 back to a private key object
            const decryptedKey = node_forge.pki.privateKeyFromAsn1(decryptedInfo);

            // Verify that the original and decrypted keys match (compare key parameters)
            assert.strictEqual(decryptedKey.n.toString(16), keypair.privateKey.n.toString(16), 'Modulus should match');
            assert.strictEqual(decryptedKey.e.toString(16), keypair.privateKey.e.toString(16), 'Public exponent should match');
            assert.strictEqual(decryptedKey.d.toString(16), keypair.privateKey.d.toString(16), 'Private exponent should match');

            done();
        });
    });
});