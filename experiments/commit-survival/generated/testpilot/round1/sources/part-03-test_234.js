let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.publicKeyFromPrivateKey', function(done) {
        // Generate an Ed25519 key pair (asynchronously)
        node_forge.pki.ed25519.generateKeyPair(function(err, keypair) {
            if (err) return done(err);
            // Derive the public key from the private key using the function under test
            const derivedPub = node_forge.pki.ed25519.publicKeyFromPrivateKey({
                privateKey: keypair.privateKey
            });
            // The derived public key should be identical to the original public key
            assert.deepStrictEqual(Buffer.from(derivedPub), Buffer.from(keypair.publicKey));
            done();
        });
    });
});