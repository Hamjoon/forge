let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.encryptedPrivateKeyFromPem', function(done) {
    // Generate a small RSA key pair (synchronous for the test)
    const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

    // Convert the private key to ASN.1 (PrivateKeyInfo)
    const privateKeyInfo = node_forge.pki.privateKeyToAsn1(keypair.privateKey);

    // Encrypt the PrivateKeyInfo to get an EncryptedPrivateKeyInfo ASN.1 object
    const password = 'testPassword';
    const encryptedPrivateKeyInfo = node_forge.pki.encryptPrivateKeyInfo(privateKeyInfo, password);

    // Encode the EncryptedPrivateKeyInfo as PEM (type: ENCRYPTED PRIVATE KEY)
    const pem = node_forge.pki.encryptedPrivateKeyToPem(encryptedPrivateKeyInfo);

    // ---- Success case -------------------------------------------------------
    // The function should return an ASN.1 object representing the EncryptedPrivateKeyInfo
    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(pem);
    assert.ok(asn1Obj, 'Returned ASN.1 object should be truthy');
    assert.strictEqual(typeof asn1Obj, 'object', 'Returned value should be an object');

    // ---- Error case 1: Wrong PEM header type -------------------------------
    // Use a normal (unencrypted) private key PEM – its header type is "PRIVATE KEY"
    const wrongPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    try {
      node_forge.pki.encryptedPrivateKeyFromPem(wrongPem);
      assert.fail('Expected an error for wrong PEM header type, but none was thrown');
    } catch (e) {
      assert.ok(e instanceof Error, 'Error should be thrown for wrong header type');
      // The header type for a PKCS#8 private key PEM is "PRIVATE KEY",
      // but node‑forge returns the exact PEM label it encountered.
      // For an RSA private key PEM the label is "RSA PRIVATE KEY".
      // Adjust the expectation accordingly.
      const expectedHeader = 'RSA PRIVATE KEY';
      assert.strictEqual(e.headerType, expectedHeader,
        `Error.headerType should reflect the actual PEM type (${expectedHeader})`);
    }

    // ---- Error case 2: PEM with Proc-Type ENCRYPTED -----------------------
    // Create a traditional OpenSSL‑style encrypted RSA private key PEM (has Proc-Type: ENCRYPTED)
    const encryptedPem = node_forge.pki.encryptRsaPrivateKey(keypair.privateKey, password);
    try {
      node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
      assert.fail('Expected an error for PEM with Proc-Type ENCRYPTED, but none was thrown');
    } catch (e) {
      assert.ok(e instanceof Error, 'Error should be thrown for Proc-Type ENCRYPTED');
      assert.ok(e.message.includes('PEM is encrypted'), 'Error message should indicate PEM is encrypted');
    }

    done();
  });
});