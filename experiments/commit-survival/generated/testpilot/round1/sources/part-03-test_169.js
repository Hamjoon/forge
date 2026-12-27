let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.rsa.encrypt', function(done) {
        // Generate a small RSA key pair for testing (512 bits is sufficient for a quick test)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Plain text to encrypt
        const message = 'Hello, world!';

        // Encrypt using the public key
        const encrypted = node_forge.pki.rsa.encrypt(message, keypair.publicKey);

        // Decrypt using the private key
        const decrypted = node_forge.pki.rsa.decrypt(encrypted, keypair.privateKey);

        // Verify that the decrypted text matches the original message
        assert.strictEqual(decrypted, message);

        done();
    });
});