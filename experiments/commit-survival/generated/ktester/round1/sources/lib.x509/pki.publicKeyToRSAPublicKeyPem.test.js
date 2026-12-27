const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');

describe('pki.publicKeyToRSAPublicKeyPem', function () {
  // RSA key pair used by the tests
  let keypair;

  // -------------------------------------------------------------------------
  // Suite setup – generate a small RSA key pair once for all tests.
  // -------------------------------------------------------------------------
  before(function () {
    // generateKeyPair is synchronous when a callback is omitted.
    // 512‑bit keys are fast enough for unit tests while still exercising the
    // full code path (modulus, exponent, ASN.1 encoding, PEM conversion).
    keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keypair && keypair.publicKey, 'Failed to generate RSA key pair');
  });

  // -------------------------------------------------------------------------
  // No per‑test setup/teardown needed, but hooks are kept for completeness.
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // nothing to do before each test
  });

  afterEach(function () {
    // nothing to do after each test
  });

  after(function () {
    // nothing to clean up after the suite
  });

  // -------------------------------------------------------------------------
  // 1. Basic conversion – verify PEM header/footer and that the key can be
  //    parsed back to an equivalent public key.
  // -------------------------------------------------------------------------
  it('should convert an RSA public key to PEM with correct header/footer', function () {
    const pem = node_forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey);
    // PEM must start and end with the RSA PUBLIC KEY delimiters
    assert(pem.startsWith('-----BEGIN RSA PUBLIC KEY-----'), 'Missing PEM header');
    assert(pem.trim().endsWith('-----END RSA PUBLIC KEY-----'), 'Missing PEM footer');

    // Decode the PEM back to a public key and compare modulus and exponent
    const parsedKey = node_forge.pki.publicKeyFromPem(pem);
    assert.strictEqual(
      parsedKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus mismatch after round‑trip conversion'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent mismatch after round‑trip conversion'
    );
  });

  // -------------------------------------------------------------------------
  // 2. maxline option – ensure that the PEM format is still valid when a custom
  //    maxline value is supplied.  The underlying implementation may ignore
  //    values that are too small, so we only verify that no error is thrown
  //    and that the result can be parsed back to the original key.
  // -------------------------------------------------------------------------
  it('should accept the maxline option without breaking the PEM format', function () {
    const maxLine = 10; // deliberately small to test edge‑case handling
    const pem = node_forge.pki.publicKeyToRSAPublicKeyPem(keypair.publicKey, maxLine);

    // Verify basic PEM structure
    assert(pem.startsWith('-----BEGIN RSA PUBLIC KEY-----'), 'Missing PEM header with maxline');
    assert(pem.trim().endsWith('-----END RSA PUBLIC KEY-----'), 'Missing PEM footer with maxline');

    // Ensure the PEM can be parsed back to the original key
    const parsedKey = node_forge.pki.publicKeyFromPem(pem);
    assert.strictEqual(
      parsedKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus mismatch after maxline round‑trip conversion'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent mismatch after maxline round‑trip conversion'
    );
  });

  // -------------------------------------------------------------------------
  // 3. Invalid input – passing a non‑key object should throw.
  // -------------------------------------------------------------------------
  it('should throw when called with an invalid key argument', function () {
    assert.throws(() => {
      // Passing a plain object that lacks .n/.e triggers an internal failure.
      node_forge.pki.publicKeyToRSAPublicKeyPem({ foo: 'bar' });
    }, /TypeError|cannot read property|undefined/, 'Did not throw on invalid key');
  });

  it('should throw when called with null as the key', function () {
    assert.throws(
      () => {
        forge.pki.publicKeyToRSAPublicKeyPem(null);
      },
      // The underlying `publicKeyToRSAPublicKey` will raise an error because the
      // OID cannot be determined.  We only need to ensure an exception is thrown.
      /Error|cannot read property|undefined/,
      'Did not throw on null key'
    );
  });
});
