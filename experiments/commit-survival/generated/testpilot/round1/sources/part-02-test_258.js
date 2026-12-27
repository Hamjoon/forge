let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyToPem', function(done) {
        // Generate a small RSA key pair (synchronous generation is also possible,
        // but using the async API keeps the test non‑blocking).
        node_forge.pki.rsa.generateKeyPair({bits: 512, workers: 2}, function(err, keypair) {
            if (err) return done(err);

            // Convert the private key to PEM format.
            const pem = node_forge.pki.privateKeyToPem(keypair.privateKey);

            // Basic sanity checks on the PEM output.
            assert.strictEqual(typeof pem, 'string');
            assert(pem.includes('-----BEGIN PRIVATE KEY-----'), 'PEM header missing');
            assert(pem.includes('-----END PRIVATE KEY-----'), 'PEM footer missing');

            // Convert the PEM back to a Forge private key and verify it matches the original.
            const recoveredKey = node_forge.pki.privateKeyFromPem(pem);
            assert.strictEqual(recoveredKey.n.toString(16), keypair.privateKey.n.toString(16), 'Modulus mismatch');
            assert.strictEqual(recoveredKey.e.toString(16), keypair.privateKey.e.toString(16), 'Public exponent mismatch');

            done();
        });
    });
});