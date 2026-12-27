const assert = require('assert');
const node_forge = require('node-forge');

describe('pki.publicKeyToPem', function () {
  let keypair; // will hold the generated RSA key pair

  // Generate a small RSA key pair once for all tests.
  before(function () {
    // generateKeyPair can be called synchronously when no callback is supplied.
    // Use a modest key size to keep the test fast.
    keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
    assert(keypair && keypair.publicKey && keypair.privateKey,
      'Failed to generate RSA key pair for tests');
  });

  beforeEach(function () {
    // No per‑test setup needed at the moment.
  });

  afterEach(function () {
    // No per‑test teardown needed.
  });

  after(function () {
    // Clean up references.
    keypair = null;
  });

  it('should return a PEM string with correct header/footer', function () {
    const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);
    // PEM should be a string.
    assert.strictEqual(typeof pem, 'string');
    // Header and footer must be present.
    assert(pem.includes('-----BEGIN PUBLIC KEY-----'),
      'Missing PEM header');
    assert(pem.includes('-----END PUBLIC KEY-----'),
      'Missing PEM footer');
    // The content between header/footer should be base64‑encoded data.
    const body = pem
      .replace('-----BEGIN PUBLIC KEY-----', '')
      .replace('-----END PUBLIC KEY-----', '')
      .replace(/\r?\n/g, '');
    // Base64 strings length should be a multiple of 4.
    assert.strictEqual(body.length % 4, 0,
      'PEM body is not valid base64');
  });

  it('should be reversible via publicKeyFromPem', function () {
    const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const recoveredKey = node_forge.pki.publicKeyFromPem(pem);
    // Compare the essential RSA parameters.
    assert.strictEqual(
      recoveredKey.n.toString(16),
      keypair.publicKey.n.toString(16),
      'Modulus does not match after PEM round‑trip');
    assert.strictEqual(
      recoveredKey.e.toString(16),
      keypair.publicKey.e.toString(16),
      'Exponent does not match after PEM round‑trip');
  });

  it('should respect the maxline option (default 64)', function () {
    const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);
    const lines = pem.split(/\r?\n/);
    // First and last lines are the header/footer, ignore them.
    const bodyLines = lines.slice(1, -1);
    // Every body line length must be <= 64 characters.
    bodyLines.forEach((line, idx) => {
      assert(
        line.length <= 64,
        `Line ${idx + 2} exceeds default max line length of 64`);
    });
  });

  it('should allow a custom maxline value', function () {
    const customMax = 30;
    const pem = node_forge.pki.publicKeyToPem(keypair.publicKey, customMax);
    const lines = pem.split(/\r?\n/);
    const bodyLines = lines.slice(1, -1);
    bodyLines.forEach((line, idx) => {
      assert(
        line.length <= customMax,
        `Line ${idx + 2} exceeds custom max line length of ${customMax}`);
    });
  });

    it('should throw when the key object is missing the modulus (n)', function () {
        // Construct a key with only the exponent.
        const e = new node_forge.jsbn.BigInteger('010001', 16);
        const incompleteKey = { e }; // `n` is intentionally omitted.
        assert.throws(
          () => node_forge.pki.publicKeyToPem(incompleteKey),
          /modulus|n|missing/i,
          'Expected an error due to missing modulus (n)'
        );
      });

    it('should throw when the key argument is null', function () {
        assert.throws(
          () => node_forge.pki.publicKeyToPem(null),
          /null|undefined|invalid/i,
          'Expected an error when key is null'
        );
      });

    it('should throw when the key argument is undefined', function () {
        assert.throws(
          () => node_forge.pki.publicKeyToPem(undefined),
          /null|undefined|invalid/i,
          'Expected an error when key is undefined'
        );
      });
});
