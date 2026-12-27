let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.publicKeyToOpenSSH', function(done) {
        // Generate a small RSA key pair (fast for testing)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            // Convert the public key to OpenSSH format with a comment
            const comment = 'test@example.com';
            const openSsh = node_forge.ssh.publicKeyToOpenSSH(keypair.publicKey, comment);
            // Expected format: "ssh-rsa <base64-encoded-key> <comment>"
            assert.ok(typeof openSsh === 'string', 'Result should be a string');
            const parts = openSsh.spl})    })
})