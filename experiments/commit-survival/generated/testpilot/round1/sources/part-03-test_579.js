let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.ssh.publicKeyToOpenSSH', function(done) {
    // generate a small RSA key pair (fast for tests)
    node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
      if (err) return done(err);

      const comment = 'unit-test@example.com';
      const sshPub = node_forge.ssh.publicKeyToOpenSSH(keypair.publicKey, comment);

      // ---- basic format checks ----
      assert.strictEqual(typeof sshPub, 'string');

      // Expected format: "ssh-rsa <base64-blob> <comment>"
      const parts = sshPub.spl})    })
})