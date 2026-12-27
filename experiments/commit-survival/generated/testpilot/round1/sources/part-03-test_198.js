let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.encryptedPrivateKeyToPem', function(done) {
        // generate a small RSA key pair (synchronous generation is not provided,
        // so we use the async API and call `done` when finished)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) { return done(err); }

            // Convert the private key to a PrivateKeyInfo ASN.1 object
            const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

            // Encrypt the PrivateKeyInfo with a password, producing an EncryptedPrivateKeyInfo object
            const password = 'testPassword';
            const encryptedPrivateKeyInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password);

            // Convert the EncryptedPrivateKeyInfo to PEM using the function under test
            const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedPrivateKeyInfo);

            // Basic sanity checks on the PEM output
            assert.ok(typeof pem === 'string', 'PEM should be a string');
            assert.ok(pem.includes('ENCRYPTED PRIVATE KEY'), 'PEM should contain the ENCRYPTED PRIVATE KEY header');

            // Parse the PEM back to an EncryptedPrivateKeyInfo object
            const parsedEncryptedInfo = node_forge.pki.encryptedPrivateKeyFromPem(pem);
            assert.deepStrictEqual(
                parsedEncryptedInfo,
                encryptedPrivateKeyInfo,
                'Parsed EncryptedPrivateKeyInfo should match the original'
            );

            // Decrypt the EncryptedPrivateKeyInfo and verify it matches the original PrivateKeyInfo
            const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(parsedEncryptedInfo, password);
            assert.deepStrictEqual(
                decryptedInfo,
                privateKeyInfo,
                'Decrypted PrivateKeyInfo should match the original'
            );

            done();
        });
    });
});