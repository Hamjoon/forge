let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge'); // alias for readability

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.encrypt', function (done) {
    // generate a small RSA key pair for testing
    const bits = 512; // small size for speed in unit tests
    const e = 0x10001;

    forge.pki.rsa.generateKeyPair({ bits, e }, function (err, keypair) {
      if (err) return done(err);

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Hello RSA!';

      // Convert the message to a UTF‑8 byte string – node‑forge works with binary strings.
      const messageBytes = forge.util.encodeUtf8(message);

      // ---- Test default (legacy PKCS#1 v1.5) padding ----
      const encrypted = forge.pki.rsa.encrypt(messageBytes, publicKey); // default PKCS#1 v1.5
      const decryptedBytes = forge.pki.rsa.decrypt(encrypted, privateKey);
      const decrypted = forge.util.decodeUtf8(decryptedBytes);
      assert.strictEqual(
        decrypted,
        message,
        'Decrypted text should match original with PKCS#1 v1.5 padding'
      );

      // ---- Test raw (no padding) encryption/decryption ----
      // Use a short message that fits into the modulus size when no padding is applied.
      const rawEncrypted = forge.pki.rsa.encrypt(messageBytes, publicKey, 'RAW');
      const rawDecryptedBytes = forge.pki.rsa.decrypt(rawEncrypted, privateKey, 'RAW');
      const rawDecrypted = forge.util.decodeUtf8(rawDecryptedBytes);
      assert.strictEqual(
        rawDecrypted,
        message,
        'Decrypted text should match original with raw (no) padding'
      );

      done();
    });
  });
});