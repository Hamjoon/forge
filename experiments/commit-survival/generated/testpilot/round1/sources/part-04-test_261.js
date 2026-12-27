let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.sign', function(done) {
        // Generate an Ed25519 key pair (synchronous)
        const keypair = node_forge.pki.ed25519.generateKeyPair();

        // Message to be signed
        const message = 'Hello, world!';

        // Sign the message using the private key
        const signature = node_forge.pki.ed25519.sign({
            privateKey: keypair.privateKey,
            message: message,
            encoding: 'utf8'   // message is a UTF‑8 string
        });

        // Verify that the signature is valid for the original message
        const isValid = node_forge.pki.ed25519.verify({
            publicKey: keypair.publicKey,
            message: message,
            signature: signature,
            encoding: 'utf8'
        });
        assert.strictEqual(isValid, true, 'Signature should verify for the original message');

        // Verify that the signature fails for a tampered message
        const isInvalid = node_forge.pki.ed25519.verify({
            publicKey: keypair.publicKey,
            message: message + 'tampered',
            signature: signature,
            encoding: 'utf8'
        });
        assert.strictEqual(isInvalid, false, 'Signature should not verify for a tampered message');

        // The Ed25519 signature should be exactly 64 bytes long
        assert.strictEqual(signature.length, 64, 'Signature length should be 64 bytes');

        done();
    });
});