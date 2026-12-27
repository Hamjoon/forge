let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptPrivateKeyInfo', function(done) {
    // Generate a small RSA key pair (fast for testing)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to a PKCS#8 PrivateKeyInfo ASN.1 object
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

    // Encrypt the PrivateKeyInfo with a password using default options (aes128)
    const password = 'mySecretPassword';
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password);

    // Basic sanity checks on the returned ASN.1 structure
    assert.strictEqual(
      encryptedInfo.type,
      node_forge.asn1.Type.SEQUENCE,
      'EncryptedPrivateKeyInfo should be a SEQUENCE'
    );
    assert.strictEqual(
      encryptedInfo.value.length,
      2,
      'EncryptedPrivateKeyInfo should contain two elements (algorithm, data)'
    );

    // Decrypt the encrypted structure back to a PrivateKeyInfo ASN.1 object
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);

    // Convert the decrypted ASN.1 back to a private key object
    const decryptedKey = node_forge.pki.privateKeyFromAsn1(decryptedInfo);

    // Verify that the original and decrypted keys are identical
    assert.ok(keypair.privateKey.n.equals(decryptedKey.n), 'Modulus (n) should match');
    assert.ok(keypair.privateKey.e.equals(decryptedKey.e), 'Public exponent (e) should match');
    assert.ok(keypair.privateKey.d.equals(decryptedKey.d), 'Private exponent (d) should match');

    done();
  });
});