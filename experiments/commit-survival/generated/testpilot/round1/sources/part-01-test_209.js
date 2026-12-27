// test_node_forge.js
const assert = require('assert');
const forge = require('node-forge');
const {describe, it} = require('mocha');   // use the exported BDD functions

describe('test node_forge', function () {
  it('test node-forge.pki.encryptPrivateKeyInfo', function () {
    // Generate a small RSA key pair (synchronous for simplicity)
    const keypair = forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to a PrivateKeyInfo ASN.1 object
    const privateKeyInfo = forge.pki.privateKeyToAsn1(keypair.privateKey);

    // Password to encrypt with
    const password = 'test-password';

    // Encrypt the PrivateKeyInfo
    const encrypted = forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
      algorithm: 'aes256'   // deterministic algorithm for the test
    });

    // Decrypt the encrypted PrivateKeyInfo
    const decryptedInfo = forge.pki.decryptPrivateKeyInfo(encrypted, password);

    // Convert the decrypted ASN.1 back to a PrivateKey object
    const decryptedKey = forge.pki.privateKeyFromAsn1(decryptedInfo);

    // Compare the original and decrypted keys by converting both to PEM
    const originalPem = forge.pki.privateKeyToPem(keypair.privateKey);
    const decryptedPem = forge.pki.privateKeyToPem(decryptedKey);

    // The PEM strings should be identical
    assert.strictEqual(
      originalPem,
      decryptedPem,
      'Decrypted key does not match the original'
    );
  });
});