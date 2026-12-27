let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyToPem', function(done) {
        // Generate a small RSA key pair (fast for tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const privateKey = keypair.privateKey;

        // Convert the private key to PEM format
        const pem = node_forge.pki.privateKeyToPem(privateKey);

        // Verify PEM header/footer
        assert.ok(pem.startsWith('-----BEGIN RSA PRIVATE KEY-----'), 'PEM should start with the correct header');
        assert.ok(pem.trim().endsWith('-----END RSA PRIVATE KEY-----'), 'PEM should end with the correct footer');

        // Convert the PEM back to a Forge private key
        const recoveredKey = node_forge.pki.privateKeyFromPem(pem);

        // Compare the essential components of the original and recovered keys
        assert.strictEqual(recoveredKey.n.toString(16), privateKey.n.toString(16), 'Modulus (n) should match');
        assert.strictEqual(recoveredKey.e.toString(16), privateKey.e.toString(16), 'Public exponent (e) should match');
        assert.strictEqual(recoveredKey.d.toString(16), privateKey.d.toString(16), 'Private exponent (d) should match');

        done();
    });
});