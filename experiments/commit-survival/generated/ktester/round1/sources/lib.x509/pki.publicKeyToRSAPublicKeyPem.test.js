const assert = require('assert');
const forge = require('node-forge');

describe('pki.publicKeyToRSAPublicKeyPem', function () {
  let rsaKeyPair; // will hold the generated RSA key pair

  // Generate a fresh RSA key pair once for the whole suite
  before(function () {
    // node‑forge's RSA key generation is synchronous for the default size;
    // 1024‑bit is fast enough for unit‑test purposes.
    rsaKeyPair = forge.pki.rsa.generateKeyPair({ bits: 1024, e: 0x10001 });
    assert(rsaKeyPair && rsaKeyPair.publicKey, 'Failed to generate RSA key pair');
  });

  it('should return a PEM string with the correct header/footer', function () {
    const pem = forge.pki.publicKeyToRSAPublicKeyPem(rsaKeyPair.publicKey);
    const header = '-----BEGIN RSA PUBLIC KEY-----';
    const footer = '-----END RSA PUBLIC KEY-----';
    assert.ok(pem.includes(header), 'PEM header missing');
    assert.ok(pem.includes(footer), 'PEM footer missing');
  });

  it('should produce a PEM that can be parsed back to the original public key', function () {
    const pem = forge.pki.publicKeyToRSAPublicKeyPem(rsaKeyPair.publicKey);
    const parsedKey = forge.pki.publicKeyFromPem(pem);
    // Compare modulus (n) and public exponent (e)
    assert.strictEqual(
      parsedKey.n.toString(16),
      rsaKeyPair.publicKey.n.toString(16),
      'Modulus does not match after round‑trip'
    );
    assert.strictEqual(
      parsedKey.e.toString(16),
      rsaKeyPair.publicKey.e.toString(16),
      'Exponent does not match after round‑trip'
    );
  });

  it('should accept a maxline argument without throwing and still produce a valid PEM', function () {
    // Use an arbitrary maxline value; the implementation may ignore it,
    // but it should not cause an exception and the result must still be a PEM.
    const maxline = 10;
    const pem = forge.pki.publicKeyToRSAPublicKeyPem(rsaKeyPair.publicKey, maxline);
    const header = '-----BEGIN RSA PUBLIC KEY-----';
    const footer = '-----END RSA PUBLIC KEY-----';
    assert.ok(pem.includes(header), 'PEM header missing when maxline is supplied');
    assert.ok(pem.includes(footer), 'PEM footer missing when maxline is supplied');
  });

  it('should throw a TypeError when called without a public key object', function () {
    assert.throws(
      () => forge.pki.publicKeyToRSAPublicKeyPem(undefined),
      TypeError,
      'Expected a TypeError when key argument is missing or not an object'
    );
  });
});
