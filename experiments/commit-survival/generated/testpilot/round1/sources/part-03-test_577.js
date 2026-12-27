// test/node_forge_ssh.test.js
const assert = require('assert');
const forge = require('node-forge');

describe('node-forge SSH utilities', function () {
  it('publicKeyToOpenSSH should return a correctly formatted string', function (done) {
    // Generate a small RSA key pair (asynchronous API)
    forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 }, function (err, keypair) {
      if (err) return done(err);

      // Build the minimal key object expected by publicKeyToOpenSSH
      const key = { e: keypair.publicKey.e, n: keypair.publicKey.n };
      const comment = 'my-test-key';

      // Call the function under test
      const result = forge.ssh.publicKeyToOpenSSH(key, comment);

      try {
        // -----------------------------------------------------------------
        // 1. Verify the overall format: "ssh-rsa <base64> <comment>"
        // -----------------------------------------------------------------
        const parts = result.spl