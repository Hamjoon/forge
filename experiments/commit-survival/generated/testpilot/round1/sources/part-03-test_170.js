let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.rsa.encrypt', function(done) {
    // generate a small RSA key pair for testing
    const bits = 512; // small size for speed in unit tests
    const e = 0x10001;
    node_forge.pki.rsa.generateKeyPair({bits, e}, function(err, keypair) {
      if (err) return done(err);

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Hello RSA!';

      // ---- Test default (legacy PKCS#1 v1.5) padding ----
      const encrypted = node_forge.pki.rsa.encrypt(message, publicKey);
      const decrypted = node_forge.pki.rsa.decrypt(encrypted, privateKey);
      assert.strictEqual(decrypted, message, 'Decrypted text should match original with PKCS#1 v1.5 padding');

      // ---- Test raw (no padding) encryption/decryption ----
      // Use a short message that fits into the modulus size when no padding is applied
      const rawEncrypted = node_forge.pki.rsa.encrypt(message, publicKey, true);
      const rawDecrypted = node_forge.pki.rsa.decrypt(rawEncrypted, privateKey, true);
      assert.strictEqual(rawDecrypted, message, 'Decrypted text should match original with raw (no) padding');

      done();
    });
  });
});