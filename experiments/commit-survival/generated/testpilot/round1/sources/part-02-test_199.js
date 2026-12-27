let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.pki.decryptPrivateKeyInfo', function (done) {
    // Generate a small RSA key pair (small size for fast test)
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

    // Convert the private key to a PrivateKeyInfo ASN.1 object
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);
    const password = 'testPassword123!';

    // Encrypt the PrivateKeyInfo using a supported algorithm.
    // NOTE: In node‑forge the algorithm name must include the mode (e.g. "aes256-cbc").
    const encryptedInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password, {
      algorithm: 'aes256-cbc', // <-- use the full algorithm name
      count: 5,                // low iteration count for speed in test
      saltSize: 8
    });

    // Decrypt with the correct password
    const decryptedInfo = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);
    // Compare the DER encodings of the original and decrypted PrivateKeyInfo
    const originalDer = node_forge.asn1.toDer(privateKeyInfo).getBytes();
    const decryptedDer = node_forge.asn1.toDer(decryptedInfo).getBytes();
    assert.strictEqual(
      decryptedDer,
      originalDer,
      'Decrypted PrivateKeyInfo should match the original'
    );

    // Decrypt with an incorrect password – should return null
    const wrong = node_forge.pki.decryptPrivateKeyInfo(encryptedInfo, 'wrongPassword');
    assert.strictEqual(wrong, null, 'Decryption with wrong password should return null');

    done();
  });
});