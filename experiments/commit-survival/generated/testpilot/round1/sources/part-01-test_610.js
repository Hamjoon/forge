// test-node_forge.js
let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.ssh.getPublicKeyFingerprint', function (done) {
    // generate a small RSA key pair (asynchronous style)
    forge.pki.rsa.generateKeyPair({ bits: 512, workers: 2 }, function (err, keypair) {
      if (err) {
        return done(err);
      }
      const publicKey = keypair.publicKey;

      // Default fingerprint (sha1, colon‑separated hex)
      const fpDefault = forge.ssh.getPublicKeyFingerprint(publicKey);
      // Same fingerprint but without colons (hex encoding)
      const fpHex = forge.ssh.getPublicKeyFingerprint(publicKey, { encoding: 'hex' });
      // Fingerprint using MD5 (hex encoding) – length should be 32 hex chars (16 bytes)
      const fpMD5 = forge.ssh.getPublicKeyFingerprint(publicKey, {
        md: forge.md.md5.create(),
        encoding: 'hex'
      });

      // Verify that the colon‑separated version matches the hex version when colons are removed
      const fpDefaultNoColons = fpDefault.replace(/:/g, '').toLowerCase();
      assert.strictEqual(fpDefaultNoColons, fpHex.toLowerCase());

      // Verify MD5 fingerprint length (32 hex characters)
      assert.strictEqual(fpMD5.length, 32);

      done();
    });
  });
});