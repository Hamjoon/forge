const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.privateKeyFromPem', function () {
  // RSA keypair that will be reused across tests
  let keypair;
  // PEM representation of the unencrypted private key
  let unencryptedPem;
  // PEM representation of an encrypted private key (password: "test")
  let encryptedPem;

  before(function () {
    // Generate a small RSA keypair for testing (512 bits is fast enough)
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    // Convert the private key to PEM (unencrypted)
    unencryptedPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    // Convert the same private key to an encrypted PEM using a password
    encryptedPem = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      'test' // password
    );
  });

  after(function () {
    // Clean up references (optional, helps GC in long test runs)
    keypair = null;
    unencryptedPem = null;
    encryptedPem = null;
  });

  it('should correctly decode a valid unencrypted RSA PRIVATE KEY PEM', function () {
    const decodedKey = node_forge.pki.privateKeyFromPem(unencryptedPem);
    // Verify that the decoded key matches the original keypair
    assert.strictEqual(
      decodedKey.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Modulus (n) should be identical'
    );
    assert.strictEqual(
      decodedKey.e.toString(16),
      keypair.privateKey.e.toString(16),
      'Public exponent (e) should be identical'
    );
    assert.strictEqual(
      decodedKey.d.toString(16),
      keypair.privateKey.d.toString(16),
      'Private exponent (d) should be identical'
    );
  });

  it('should accept PEM with header "PRIVATE KEY" (PKCS#8) as well as "RSA PRIVATE KEY"', function () {
    // Convert the RSA private key to PKCS#8 PEM (type "PRIVATE KEY")
    const pkcs8Pem = node_forge.pki.privateKeyInfoToPem(
      node_forge.pki.privateKeyToAsn1(keypair.privateKey)
    );
    const decodedKey = node_forge.pki.privateKeyFromPem(pkcs8Pem);
    // Basic sanity check – modulus must match
    assert.strictEqual(
      decodedKey.n.toString(16),
      keypair.privateKey.n.toString(16),
      'Modulus (n) should match for PKCS#8 PEM'
    );
  });

  it('should throw an error when PEM header type is not a private key', function () {
    // Build a minimal, self‑signed certificate so that certificateToPem succeeds
    const cert = node_forge.pki.createCertificate();
    cert.publicKey = keypair.publicKey;
    cert.serialNumber = '01';
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
    cert.setSubject([{
      name: 'commonName',
      value: 'example.org'
    }]);
    cert.setIssuer(cert.subject.attributes);
    cert.sign(keypair.privateKey);
    const certPem = node_forge.pki.certificateToPem(cert);

    try {
      node_forge.pki.privateKeyFromPem(certPem);
      assert.fail('Expected an error to be thrown for non‑private‑key PEM');
    } catch (err) {
      // The function should throw a generic Error with an additional headerType property
      assert(err instanceof Error, 'Thrown object should be an Error');
      assert.strictEqual(
        err.message.includes('header type'),
        true,
        'Error message should mention header type'
      );
      // The header type extracted from the PEM should be attached to the error
      assert.strictEqual(err.headerType, 'CERTIFICATE');
    }
  });

  it('should throw an error when PEM is encrypted', function () {
    try {
      node_forge.pki.privateKeyFromPem(encryptedPem);
      assert.fail('Expected an error to be thrown for encrypted PEM');
    } catch (err) {
      assert(err instanceof Error, 'Thrown object should be an Error');
      // The library may report either an "encrypted" message or a generic header‑type message.
      const containsEncrypted = err.message.includes('encrypted');
      const containsHeader = err.message.includes('header type');
      assert(
        containsEncrypted || containsHeader,
        'Error message should mention encryption or header type'
      );
    }
  });
});
