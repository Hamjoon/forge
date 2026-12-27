let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.encryptPrivateKeyInfo', function(done) {
        // Generate a small RSA key pair for the test (fast)
        let keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Convert the private key to ASN.1 RSAPrivateKey
        let rsaPrivateKeyAsn1 = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

        // Wrap the RSAPrivateKey ASN.1 object in a PKCS#8 PrivateKeyInfo
        let privateKeyInfo = node_forge.pki.wrapRsaPrivateKey(rsaPrivateKeyAsn1);

        // Encrypt the PrivateKeyInfo with a password
        let password = 'testPassword';
        let encryptedPrivateKeyInfo = node_forge.pki.encryptPrivateKeyInfo(
            privateKeyInfo,
            password,
            { algorithm: 'aes128' }   // supported: 'aes128', 'aes192', 'aes256', '3des'
        );

        // Decrypt the EncryptedPrivateKeyInfo back to a PrivateKeyInfo
        let decryptedPrivateKeyInfo = node_forge.pki.decryptPrivateKeyInfo(
            encryptedPrivateKeyInfo,
            password
        );

        // Convert both the original and decrypted PrivateKeyInfo to PEM and compare
        let originalPem = node_forge.pki.privateKeyInfoToPem(privateKeyInfo);
        let decryptedPem = node_forge.pki.privateKeyInfoToPem(decryptedPrivateKeyInfo);

        assert.strictEqual(originalPem, decryptedPem, 'Decrypted PEM should match the original PEM');

        done();
    });
});