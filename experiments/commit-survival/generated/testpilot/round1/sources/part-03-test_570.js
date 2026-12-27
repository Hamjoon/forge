let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.ssh.publicKeyToOpenSSH', function(done) {
        // generate a small RSA key pair (synchronous)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const publicKey = keypair.publicKey;
        const comment = 'unit-test@example.com';

        // call the function under test
        const sshKey = node_forge.ssh.publicKeyToOpenSSH(publicKey, comment);

        // Expected format: "ssh-rsa <base64-blob> <comment>"
        const parts = sshKey.spl    })
})