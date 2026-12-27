let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

mocha.describe('test node_forge', function() {
  mocha.it('test node-forge.pki.encryptPrivateKeyInfo', function(done) {
    // Generate a small RSA key pair (synchronous for simplicity)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to a PrivateKeyInfo ASN.1 object
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

    // Password to encrypt with
    const password = 'test‑password';

    // Encrypt the PrivateKeyInfo
    const encrypted = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
      algorithm: 'aes256'   // use a deterministic algorithm for the test
    });

    // Decrypt the encrypted PrivateKeyInfo
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encrypted, password);

    // Convert the decrypted ASN.1 back to a PrivateKey object
    const decryptedKey = node_forge.pki.privateKeyFromAsn1(decryptedInfo);

    // Compare the original and decrypted keys by converting both to PEM
    const originalPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    const decryptedPem = node_forge.pki.privateKeyToPem(decryptedKey);

    // The PEM strings should be identical
    assert.strictEqual(originalPem, decryptedPem, 'Decrypted key does not match the original');

    done();
  });
});