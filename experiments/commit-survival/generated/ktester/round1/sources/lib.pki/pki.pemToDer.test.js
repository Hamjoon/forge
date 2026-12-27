const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.pemToDer', function () {
  // Holds a PEM string for the tests
  let plainPem;
  let encryptedPem;

  // Generate a fresh RSA key pair before the suite runs
  before(function () {
    // 512‑bit keys are fast for tests; security is not a concern here
    const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    plainPem = node_forge.pki.privateKeyToPem(keypair.privateKey);
    // encrypt the private key with a passphrase – this will produce an ENCRYPTED PEM
    encryptedPem = node_forge.pki.encryptRsaPrivateKey(
      keypair.privateKey,
      'test-passphrase'
    );
  });

  // No per‑test setup required
  beforeEach(function () {});

  // No per‑test teardown required
  afterEach(function () {});

  // No suite‑wide teardown required
  after(function () {});

  it('should convert a plain PEM to a DER buffer', function () {
    const derBuffer = node_forge.pki.pemToDer(plainPem);
    // The result should be a forge util ByteStringBuffer
    assert.ok(derBuffer, 'Result should be truthy');
    // Verify that the DER bytes correspond to the ASN.1 representation of the key
    const asn1Obj = node_forge.asn1.fromDer(derBuffer);
    const recoveredKey = node_forge.pki.privateKeyFromAsn1(asn1Obj);
    // The recovered key should match the original key (modulus & exponent)
    const originalKey = node_forge.pki.privateKeyFromPem(plainPem);
    assert.strictEqual(
      recoveredKey.n.toString(16),
      originalKey.n.toString(16),
      'Modulus should be identical after round‑trip'
    );
    assert.strictEqual(
      recoveredKey.e.toString(16),
      originalKey.e.toString(16),
      'Public exponent should be identical after round‑trip'
    );
  });

  it('should convert an encrypted PEM to DER but not be parsable as a private key', function () {
    const derBuffer = node_forge.pki.pemToDer(encryptedPem);
    // The conversion itself should succeed and return a buffer
    assert.ok(derBuffer, 'Result should be truthy');

    // Attempting to interpret the DER as an unencrypted private key should fail
    const asn1Obj = node_forge.asn1.fromDer(derBuffer);
    assert.throws(
      () => node_forge.pki.privateKeyFromAsn1(asn1Obj),
      /encrypted|unsupported|error/i,
      'Expected an error when trying to parse encrypted DER as a private key'
    );
  });
});
