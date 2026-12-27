let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.pki.rsa.decrypt', function (done) {
    // generate a small RSA key pair (asynchronous style via callback)
    node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      const publicKey = keypair.publicKey;
      const privateKey = keypair.privateKey;
      const message = 'Test message for RSA decryption';

      // encrypt the message with the public key (PKCS#1 v1.5 padding is default)
      const encrypted = node_forge.pki.rsa.encrypt(message, publicKey);

      // decrypt using the function under test.
      // NOTE: the third argument (scheme) should be omitted or set to a valid string.
      // Passing `false` caused the "bitLength" error.
      const decrypted = node_forge.pki.rsa.decrypt(encrypted, privateKey);

      // verify that the decrypted text matches the original message
      assert.strictEqual(decrypted, message);
      done();
    });
  });
});