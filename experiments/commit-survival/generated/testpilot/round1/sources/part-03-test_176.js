// test-node-forge-rsa.js
const forge = require('node-forge');
const assert = require('assert');

describe('test node_forge', function () {
  it('RSA encrypt/decrypt works', function (done) {
    // generate a small RSA key pair for the test
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      const message = 'Hello, RSA!';

      // Convert the message to a binary string (UTF‑8 encoded)
      const messageBytes = forge.util.encodeUtf8(message);

      // Encrypt with the public key (high‑level API)
      const encrypted = keypair.publicKey.encrypt(messageBytes, 'RSAES-PKCS1-V1_5');

      // Decrypt with the private key (high‑level API)
      const decryptedBytes = keypair.privateKey.decrypt(encrypted, 'RSAES-PKCS1-V1_5');
      const decrypted = forge.util.decodeUtf8(decryptedBytes);

      // Verify that the decrypted text matches the original message
      assert.strictEqual(decrypted, message);
      done();
    });
  });
});