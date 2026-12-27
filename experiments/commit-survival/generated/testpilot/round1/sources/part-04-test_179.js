let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.rsa.decrypt', function(done) {
        // Generate a small RSA key pair for the test (fast)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const message = 'Test message 123!';

        // Encrypt the message with the public key
        const encrypted = node_forge.pki.rsa.encrypt(message, keypair.publicKey);

        // Decrypt the ciphertext with the private key using the function under test
        const decrypted = node_forge.pki.rsa.decrypt(encrypted, keypair.privateKey);

        // Verify that the decrypted text matches the original message
        assert.strictEqual(decrypted, message);
        done();
    });
});