let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.privateKeyToPem', function (done) {
    // Generate a small RSA key pair (asynchronous, non‑blocking)
    forge.pki.rsa.generateKeyPair({ bits: 512, workers: 2 }, function (err, keypair) {
      if (err) return done(err);

      // Convert the private key to **PKCS#8** PEM format.
      // This produces the header/footer `-----BEGIN PRIVATE KEY-----` / `-----END PRIVATE KEY-----`.
      const pem = forge.pki.privateKeyToPem(keypair.privateKey, { algorithm: 'pkcs8' });

      // Basic sanity checks on the PEM output.
      assert.strictEqual(typeof pem, 'string');
      assert(pem.includes('-----BEGIN PRIVATE KEY-----'), 'PEM header missing');
      assert(pem.includes('-----END PRIVATE KEY-----'), 'PEM footer missing');

      // Convert the PEM back to a Forge private key and verify it matches the original.
      const recoveredKey = forge.pki.privateKeyFromPem(pem);
      assert.strictEqual(
        recoveredKey.n.toString(16),
        keypair.privateKey.n.toString(16),
        'Modulus mismatch'
      );
      assert.strictEqual(
        recoveredKey.e.toString(16),
        keypair.privateKey.e.toString(16),
        'Public exponent mismatch'
      );

      done();
    });
  });
});