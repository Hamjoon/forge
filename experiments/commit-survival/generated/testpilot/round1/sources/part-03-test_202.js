let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyFromPem', function(done) {
        // Generate a temporary RSA key pair (small size for speed)
        node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function(err, keypair) {
            if (err) return done(err);

            // Export the public key to PEM format
            const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);

            // Import the PEM back to a public key object
            const importedPub = node_forge.pki.publicKeyFromPem(pem);

            // Verify that the imported key matches the original key
            assert.strictEqual(importedPub.n.toString(16), keypair.publicKey.n.toString(16), 'Modulus should match');
            assert.strictEqual(importedPub.e.toString(16), keypair.publicKey.e.toString(16), 'Exponent should match');

            done();
        });
    });
});