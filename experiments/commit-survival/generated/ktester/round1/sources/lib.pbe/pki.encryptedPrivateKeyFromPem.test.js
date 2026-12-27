const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.encryptedPrivateKeyFromPem', function () {
  let rsaKey;          // RSA key used for generating test PEMs
  let encryptedPem;    // PEM produced by encryptRsaPrivateKey (standard PKCS#8)
  let legacyPem;       // PEM produced by encryptRsaPrivateKey with legacy option
  let plainPem;        // Unencrypted RSA PRIVATE KEY PEM

  // Generate a small RSA key once for all tests
  before(function () {
    // 512‑bit key is fast for tests; security is irrelevant here
    rsaKey = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }).privateKey;
    // Standard PKCS#8 encrypted PEM (algorithm aes128, default options)
    encryptedPem = node_forge.pki.encryptRsaPrivateKey(rsaKey, 'test-pass');
    // Legacy OpenSSL‑style encrypted PEM (procType ENCRYPTED)
    legacyPem = node_forge.pki.encryptRsaPrivateKey(rsaKey, 'test-pass', {
      legacy: true,
      algorithm: 'aes128'
    });
    // Plain (unencrypted) PEM for negative test
    plainPem = node_forge.pki.privateKeyToPem(rsaKey);
  });

  after(function () {
    // Cleanup references
    rsaKey = null;
    encryptedPem = null;
    legacyPem = null;
    plainPem = null;
  });

  it('should decode a valid ENCRYPTED PRIVATE KEY PEM into an ASN.1 object', function () {
    const asn1Obj = node_forge.pki.encryptedPrivateKeyFromPem(encryptedPem);
    // The returned object should be an ASN.1 SEQUENCE (EncryptedPrivateKeyInfo)
    assert.strictEqual(asn1Obj.type, node_forge.asn1.Type.SEQUENCE);
    // Verify that the structure contains the expected two children:
    //   [0] encryptionAlgorithm (SEQUENCE)
    //   [1] encryptedData (OCTETSTRING)
    assert.ok(Array.isArray(asn1Obj.value));
    assert.strictEqual(asn1Obj.value.length, 2);
    assert.strictEqual(asn1Obj.value[0].type, node_forge.asn1.Type.SEQUENCE);
    assert.strictEqual(asn1Obj.value[1].type, node_forge.asn1.Type.OCTETSTRING);
  });

  it('should throw an error when PEM header type is not ENCRYPTED PRIVATE KEY', function () {
    try {
      node_forge.pki.encryptedPrivateKeyFromPem(plainPem);
      // If no error is thrown, the test should fail
      assert.fail('Expected an error due to incorrect PEM header type');
    } catch (err) {
      assert.ok(err instanceof Error, 'Error instance expected');
      // node‑forge reports the actual header it found (e.g., "RSA PRIVATE KEY")
      assert.strictEqual(err.headerType, 'RSA PRIVATE KEY');
      assert.match(err.message, /PEM header type is "ENCRYPTED PRIVATE KEY"/);
    }
  });

  it('should throw an error when the PEM is already encrypted (legacy format)', function () {
    try {
      node_forge.pki.encryptedPrivateKeyFromPem(legacyPem);
      assert.fail('Expected an error because the PEM is encrypted (procType ENCRYPTED)');
    } catch (err) {
      assert.ok(err instanceof Error, 'Error instance expected');
      // Legacy encrypted PEMs have a "RSA PRIVATE KEY" header, which the function
      // treats as an unsupported header type.
      assert.strictEqual(err.headerType, 'RSA PRIVATE KEY');
      assert.match(err.message, /PEM header type is "ENCRYPTED PRIVATE KEY"/);
    }
  });
});
