let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.ed25519.generateKeyPair', function(done) {
        // Generate an Ed25519 key pair
        const keypair = node_forge.pki.ed25519.generateKeyPair();

        // Basic sanity checks on the generated keys
        assert.ok(keypair, 'Key pair should be defined');
        assert.ok(keypair.privateKey, 'Private key should be defined');
        assert.ok(keypair.publicKey, 'Public key should be defined');

        // The keys should be Uint8Array (or Buffer) with expected lengths
        // Ed25519 private key is 64 bytes, public key is 32 bytes
        const privLen = keypair.privateKey.length || keypair.privateKey.byteLength;
        const pubLen = keypair.publicKey.length || keypair.publicKey.byteLength;
        assert.strictEqual(privLen, 64, 'Private key should be 64 bytes');
        assert.strictEqual(pubLen, 32, 'Public key should be 32 bytes');

        // Sign and verify a message to ensure the key pair works
        const message = Buffer.from('unit-test-message');
        const signature = node_forge.pki.ed25519.sign(message, keypair.privateKey);
        assert.ok(signature, 'Signature should be generated');

        const verified = node_forge.pki.ed25519.verify(keypair.publicKey, message, signature);
        assert.ok(verified, 'Signature should verify correctly');

        done();
    });
});