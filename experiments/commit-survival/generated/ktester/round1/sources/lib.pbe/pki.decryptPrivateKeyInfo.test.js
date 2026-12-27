const assert = require('assert');
const forge = require('node-forge');

describe('pki.decryptPrivateKeyInfo', function () {
  // shared fixtures
  let rsaKey;
  let password;
  let encryptedInfo; // ASN.1 EncryptedPrivateKeyInfo

  before(function () {
    // generate a simple RSA key (small for speed)
    const bits = 512;
    const e = 0x10001;
    rsaKey = forge.pki.rsa.generateKeyPair({ bits, e }).privateKey;

    // password used for encryption/decryption
    password = 'test-password';

    // encrypt the PrivateKeyInfo to obtain a valid EncryptedPrivateKeyInfo
    const privateKeyInfo = forge.pki.privateKeyToAsn1(rsaKey);
    const wrapped = forge.pki.wrapRsaPrivateKey(privateKeyInfo);
    encryptedInfo = forge.pki.encryptPrivateKeyInfo(wrapped, password, {
      algorithm: 'aes128',
      count: 1000,
      saltSize: 8
    });
  });

  after(function () {
    // clear references
    rsaKey = null;
    encryptedInfo = null;
  });

  it('should correctly decrypt a valid EncryptedPrivateKeyInfo', function () {
    // Attempt decryption
    const decryptedAsn1 = forge.pki.decryptPrivateKeyInfo(encryptedInfo, password);
    // The result should be an ASN.1 PrivateKeyInfo structure
    assert.ok(decryptedAsn1, 'Decryption returned null/undefined');

    // Convert back to RSA key and compare modulus (a cheap but reliable check)
    const decryptedKey = forge.pki.privateKeyFromAsn1(decryptedAsn1);
    assert.strictEqual(
      decryptedKey.n.toString(16),
      rsaKey.n.toString(16),
      'Decrypted key modulus does not match original'
    );
  });

  it('should throw an error when given an object that is not EncryptedPrivateKeyInfo', function () {
    // Create a bogus ASN.1 object (e.g., a simple OCTET STRING)
    const bogus = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OCTETSTRING,
      false,
      'not-encrypted'
    );

    assert.throws(() => {
      forge.pki.decryptPrivateKeyInfo(bogus, password);
    }, err => {
      // Ensure the thrown error is the one we expect from validation failure
      return err instanceof Error && /Cannot read encrypted private key/.test(err.message);
    });
  });
});
