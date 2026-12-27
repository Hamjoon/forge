let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.decryptPrivateKeyInfo', function(done) {
    // generate a small RSA key pair (fast for tests)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    const privateKey = keypair.privateKey;

    // password to encrypt/decrypt with
    const password = 'testPassword123!';

    // encrypt the private key to a PEM (PKCS#8 EncryptedPrivateKeyInfo)
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(privateKey, password, {
      algorithm: 'aes256'   // use a known algorithm
    });

    // convert the PEM back to an ASN.1 EncryptedPrivateKeyInfo object
    const encryptedAsn1 = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);

    // now decrypt the ASN.1 object using the function under test
    const decryptedInfoAsn1 = node_forge.pki.decryptPrivateKeyInfo(encryptedAsn1, password);
    assert.ok(decryptedInfoAsn1, 'decryptedInfoAsn1 should not be null');

    // convert the decrypted PrivateKeyInfo ASN.1 back to a private key object
    const decryptedPrivateKey = node_forge.pki.privateKeyFromAsn1(decryptedInfoAsn1);

    // verify that the original and decrypted keys match (compare key parameters)
    assert.deepStrictEqual(
      decryptedPrivateKey.n.toString(16),
      privateKey.n.toString(16),
      'Modulus (n) should be equal'
    );
    assert.deepStrictEqual(
      decryptedPrivateKey.e.toString(16),
      privateKey.e.toString(16),
      'Public exponent (e) should be equal'
    );
    assert.deepStrictEqual(
      decryptedPrivateKey.d.toString(16),
      privateKey.d.toString(16),
      'Private exponent (d) should be equal'
    );
    // optional: compare CRT parameters if present
    if (privateKey.p && privateKey.q) {
      assert.deepStrictEqual(
        decryptedPrivateKey.p.toString(16),
        privateKey.p.toString(16),
        'Prime p should be equal'
      );
      assert.deepStrictEqual(
        decryptedPrivateKey.q.toString(16),
        privateKey.q.toString(16),
        'Prime q should be equal'
      );
    }

    done();
  });
});