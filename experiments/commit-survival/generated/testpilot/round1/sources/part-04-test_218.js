const mocha = require('mocha');
const assert = require('assert');
const forge = require('node-forge');

describe('test node_forge', function () {
  // RSA key generation can be a little slow – give the test more time.
  this.timeout(10000);

  it('test node-forge.pki.publicKeyToPem', function (done) {
    // 1️⃣ Generate a small RSA key pair (fast enough for tests)
    const keys = forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
    const publicKey = keys.publicKey;

    // 2️⃣ Convert the public key to PEM (default maxline)
    const pem = forge.pki.publicKeyToPem(publicKey);

    // Verify PEM header/footer are present
    assert.ok(
      pem.startsWith('-----BEGIN PUBLIC KEY-----'),
      'PEM should start with header'
    );
    assert.ok(
      pem.trim().endsWith('-----END PUBLIC KEY-----'),
      'PEM should end with footer'
    );

    // 3️⃣ Convert the PEM back to a Forge public key and compare key material
    const parsedKey = forge.pki.publicKeyFromPem(pem);
    // Compare modulus (n) and exponent (e) as hex strings
    assert.strictEqual(
      publicKey.n.toString(16),
      parsedKey.n.toString(16),
      'Modulus should match'
    );
    assert.strictEqual(
      publicKey.e.toString(16),
      parsedKey.e.toString(16),
      'Exponent should match'
    );

    // 4️⃣ Test the maxline option – ensure no line exceeds the specified length
    const maxLine = 64;
    const pemWithMax = forge.pki.publicKeyToPem(publicKey, maxLine);
    const bodyLines = pemWithMax
      .spl    })
})