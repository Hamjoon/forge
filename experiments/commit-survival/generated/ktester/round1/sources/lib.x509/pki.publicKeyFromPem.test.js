const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge'); // alias used in some tests

describe('pki.publicKeyFromPem', function () {
  // RSA key pair that will be reused by the tests
  let keyPair;

  /**
   * Generate a small RSA key pair once for the whole suite.
   * A 512‑bit key is sufficient for exercising the PEM conversion
   * logic while keeping the test fast.
   */
  before(function () {
    // generateKeyPair is synchronous when a small key size is used
    keyPair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    assert(keyPair && keyPair.publicKey, 'Failed to generate test key pair');
  });

  // No per‑test state is required, but the hooks are kept for completeness
  beforeEach(function () { /* nothing to set up per test */ });
  afterEach(function () { /* nothing to clean up per test */ });
  after(function () { /* suite‑wide cleanup, if any */ });

  it('should parse a PUBLIC KEY PEM and return a usable RSA public key', function () {
    // Convert the generated public key to PEM (SubjectPublicKeyInfo format)
    const pem = node_forge.pki.publicKeyToPem(keyPair.publicKey);
    // Use the function under test
    const pubKey = node_forge.pki.publicKeyFromPem(pem);
    // Verify that the returned object looks like an RSA public key
    assert(pubKey.n, 'Missing modulus (n)');
    assert(pubKey.e, 'Missing exponent (e)');
    // The modulus and exponent should match the original key
    assert.strictEqual(pubKey.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(pubKey.e.toString(16), keyPair.publicKey.e.toString(16));
  });

  it('should also accept an RSA PUBLIC KEY PEM (PKCS#1 format)', function () {
    // Convert the generated public key to the PKCS#1 PEM format
    const pem = node_forge.pki.publicKeyToRSAPublicKeyPem(keyPair.publicKey);
    const pubKey = node_forge.pki.publicKeyFromPem(pem);
    assert(pubKey.n, 'Missing modulus (n)');
    assert(pubKey.e, 'Missing exponent (e)');
    assert.strictEqual(pubKey.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(pubKey.e.toString(16), keyPair.publicKey.e.toString(16));
  });

  it('should throw when the PEM header type is unsupported', function () {
    // Create a PEM with a different header (e.g., "CERTIFICATE")
    const fakePem = node_forge.pem.encode({
      type: 'CERTIFICATE',
      body: node_forge.util.encodeUtf8('dummy')
    });
    assert.throws(
      () => node_forge.pki.publicKeyFromPem(fakePem),
      err => err instanceof Error
    );
  });

  it('should throw when the PEM is encrypted (proc-type ENCRYPTED)', function () {
    // Build an encrypted‑type PEM manually – the body can be anything
    const encryptedPem = node_forge.pem.encode({
      type: 'PUBLIC KEY',
      body: node_forge.util.encodeUtf8('doesnotmatter'),
      procType: { type: 'ENCRYPTED' }
    });
    assert.throws(
      () => node_forge.pki.publicKeyFromPem(encryptedPem),
      err => err instanceof Error
    );
  });

  it('should parse a PUBLIC KEY PEM (SubjectPublicKeyInfo) and return a usable RSA public key', function () {
    const pem = forge.pki.publicKeyToPem(keyPair.publicKey); // SPKI format
    const pubKey = forge.pki.publicKeyFromPem(pem);
    assert(pubKey.n, 'Missing modulus (n)');
    assert(pubKey.e, 'Missing exponent (e)');
    assert.strictEqual(pubKey.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(pubKey.e.toString(16), keyPair.publicKey.e.toString(16));
  });

  it('should throw when given an empty string (no PEM block)', function () {
    assert.throws(
      () => forge.pki.publicKeyFromPem(''),
      err => err instanceof TypeError || err instanceof Error
    );
  });

  it('should return the public key from the first PEM block when multiple blocks are present', function () {
    const firstPem = forge.pki.publicKeyToPem(keyPair.publicKey);
    const secondKey = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }).publicKey;
    const secondPem = forge.pki.publicKeyToPem(secondKey);
    const concatenated = firstPem + secondPem; // two back‑to‑back PEM blocks
    const result = forge.pki.publicKeyFromPem(concatenated);
    // Result must match the first key, not the second
    assert.strictEqual(result.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(result.e.toString(16), keyPair.publicKey.e.toString(16));
  });

  it('should propagate an error when the DER payload is not valid ASN.1', function () {
    const badDerPem = `-----BEGIN PUBLIC KEY-----\nZm9vYmFy\n-----END PUBLIC KEY-----`; // "foobar"
    assert.throws(
      () => forge.pki.publicKeyFromPem(badDerPem),
      err => err instanceof Error
    );
  });

  it('should treat lower‑case PEM headers as unsupported', function () {
    const lowerCasePem = `-----BEGIN public key-----\n${forge.util.encode64('foobar')}\n-----END public key-----`;
    assert.throws(
      () => forge.pki.publicKeyFromPem(lowerCasePem),
      err => err instanceof Error
    );
  });

  it('should correctly parse PEMs with leading/trailing whitespace and CRLF line endings', function () {
    const cleanPem = forge.pki.publicKeyToPem(keyPair.publicKey);
    // Inject various whitespace and CRLFs
    const noisyPem = `\n  \r\n${cleanPem.replace(/\n/g, '\r\n')}\r\n  \n`;
    const result = forge.pki.publicKeyFromPem(noisyPem);
    assert.strictEqual(result.n.toString(16), keyPair.publicKey.n.toString(16));
    assert.strictEqual(result.e.toString(16), keyPair.publicKey.e.toString(16));
  });

  it('should throw when the input is not a string (e.g., null)', function () {
    assert.throws(
      () => forge.pki.publicKeyFromPem(null),
      err => err instanceof TypeError || err instanceof Error
    );
  });

  it('should throw when the PEM contains a non‑RSA public key (e.g., EC)', function () {
    // EC public key PEM (P‑256) taken from the JSON test suite.
    const ecPem = [
      '-----BEGIN PUBLIC KEY-----',
      'MFYwEAYHKoZIzj0CAQYFK4EEAAoDQgAE5Vt9ZcE5KcWc8K9ZyR1nKZ1dJbVZpM8',
      'Xh8K/7Y0VZ6V9lZ6vGf5j6Gk1V6Kc1f9k9XzYg6K4tV9cW1G2w==',
      '-----END PUBLIC KEY-----'
    ].join('\n');
    assert.throws(
      () => forge.pki.publicKeyFromPem(ecPem),
      err => err instanceof Error
    );
  });

  it('should throw when the PEM body is empty', function () {
    const emptyBodyPem = `-----BEGIN PUBLIC KEY-----\n-----END PUBLIC KEY-----`;
    assert.throws(
      () => forge.pki.publicKeyFromPem(emptyBodyPem),
      err => err instanceof Error
    );
  });
});
