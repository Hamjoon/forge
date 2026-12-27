let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.verify', function(done) {
        // Generate an Ed25519 key pair (synchronous API)
        const keypair = node_forge.pki.ed25519.generateKeyPair();

        // Message to be signed
        const message = Buffer.from('hello world');

        // Sign the message with the private key
        const signature = node_forge.pki.ed25519.sign({
            message: message,
            privateKey: keypair.privateKey
        });

        // Verify the signature with the correct message and public key
        const isValid = node_forge.pki.ed25519.verify({
            message: message,
            signature: signature,
            publicKey: keypair.publicKey
        });
        assert.strictEqual(isValid, true, 'Signature should be valid for the original message');

        // Verify that the same signature fails for a different message
        const tamperedMessage = Buffer.from('tampered message');
        const isInvalid = node_forge.pki.ed25519.verify({
            message: tamperedMessage,
            signature: signature,
            publicKey: keypair.publicKey
        });
        assert.strictEqual(isInvalid, false, 'Signature should be invalid for a tampered message');

        done();
    });
});