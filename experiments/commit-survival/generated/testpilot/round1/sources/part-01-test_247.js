let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyFromPem', function(done) {
        // Generate a small RSA key pair (self‑contained, no external files)
        node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function(err, keypair) {
            if (err) return done(err);

            // Convert the private key to PEM format
            const pem = node_forge.pki.privateKeyToPem(keypair.privateKey);

            // Parse the PEM back into a private key object
            const parsedKey = node_forge.pki.privateKeyFromPem(pem);

            // Verify that the important components match the original key
            assert.strictEqual(parsedKey.n.toString(16), keypair.privateKey.n.toString(16), 'Modulus (n) should match');
            assert.strictEqual(parsedKey.e.toString(16), keypair.privateKey.e.toString(16), 'Public exponent (e) should match');
            assert.strictEqual(parsedKey.d.toString(16), keypair.privateKey.d.toString(16), 'Private exponent (d) should match');
            assert.strictEqual(parsedKey.p.toString(16), keypair.privateKey.p.toString(16), 'Prime p should match');
            assert.strictEqual(parsedKey.q.toString(16), keypair.privateKey.q.toString(16), 'Prime q should match');

            done();
        });
    });
});