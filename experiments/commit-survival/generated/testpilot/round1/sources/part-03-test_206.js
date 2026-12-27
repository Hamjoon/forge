let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyFromPem', function(done) {
        // Generate a small RSA key pair (synchronous generation is not provided,
        // so we use the async API and finish the test in the callback).
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);

            // Convert the public key to PEM format.
            const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);

            // Convert the PEM back to a Forge public key.
            const pubFromPem = node_forge.pki.publicKeyFromPem(pem);

            // Verify that the key material matches the original.
            assert.strictEqual(pubFromPem.n.toString(16), keypair.publicKey.n.toString(16));
            assert.strictEqual(pubFromPem.e.toString(16), keypair.publicKey.e.toString(16));

            done();
        });
    });
});