let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node_forge.pki.decryptPrivateKeyInfo', function(done) {
    // Generate a small RSA key pair (fast for testing)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const password = 'testPassword123';

    // Encrypt the private key to PEM format using the password
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);

    // Convert the PEM‑encoded encrypted key to an EncryptedPrivateKeyInfo ASN.1 object
    const encryptedPrivateKeyInfo = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);

    // Decrypt the EncryptedPrivateKeyInfo back to a PrivateKeyInfo ASN.1 object
    const privateKeyInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedPrivateKeyInfo, password);

    // Convert the PrivateKeyInfo ASN.1 object back to a usable private key object
    const decryptedPrivateKey = node_forge.pki.privateKeyFromAsn1(privateKeyInfo);

    // Verify that the decrypted key matches the original key
    assert.strictEqual(
      decryptedPrivateKey.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Modulus (n) should match'
    );
    assert.strictEqual(
      decryptedPrivateKey.e.toString(16),
      keypair.privateKey.e.toString(16),
      'Public exponent (e) should match'
    );
    assert.strictEqual(
      decryptedPrivateKey.d.toString(16),
      keypair.privateKey.d.toString(16),
      'Private exponent (d) should match'
    );

    done();
  });
});