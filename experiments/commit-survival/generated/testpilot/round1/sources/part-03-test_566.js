let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.publicKeyToOpenSSH', function(done) {
        // Generate a small RSA key pair (synchronous generation is not provided,
        // so we use the asynchronous API and run the assertions inside the callback)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // Build the minimal key object expected by publicKeyToOpenSSH
            const key = { e: keypair.publicKey.e, n: keypair.publicKey.n };
            const comment = 'my-test-key';

            // Call the function under test
            const result = node_forge.ssh.publicKeyToOpenSSH(key, comment);

            // -----------------------------------------------------------------
            // 1. Verify the overall format: "ssh-rsa <base64> <comment>"
            // -----------------------------------------------------------------
            const parts = result.spl})    })
})