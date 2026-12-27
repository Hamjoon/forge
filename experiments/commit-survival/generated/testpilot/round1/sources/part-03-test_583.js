// test_ssh_public_key.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  // RSA key generation can occasionally take a bit longer than the default 2 s.
  // Give the test a larger timeout to avoid false failures.
  this.timeout(5000);

  it('should convert a public key to OpenSSH format with a comment', function (done) {
    // Generate a small RSA key pair (fast for testing)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      const comment = 'test@example.com';
      const openSsh = forge.ssh.publicKeyToOpenSSH(keypair.publicKey, comment);

      // Basic sanity checks
      assert.strictEqual(typeof openSsh, 'string', 'Result should be a string');

      const parts = openSsh.spl