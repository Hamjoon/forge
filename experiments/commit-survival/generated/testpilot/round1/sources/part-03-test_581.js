// test_node_forge_ssh.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  // give the test a bit more time just in case key generation is slow
  this.timeout(5000);

  it('should convert a public key to the OpenSSH format', function (done) {
    // generate a small RSA key pair (fast for tests)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      const comment = 'unit-test@example.com';
      const sshPub = forge.ssh.publicKeyToOpenSSH(keypair.publicKey, comment);

      // ---- basic format checks ----
      assert.strictEqual(typeof sshPub, 'string');

      // Expected format: "ssh-rsa <base64-blob> <comment>"
      const parts = sshPub.spl