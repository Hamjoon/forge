let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.publicKeyFromPem', function(done) {
        // Generate a small RSA key pair (fast for tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Export the public key to PEM and read it back
        const pem = node_forge.pki.publicKeyToPem(keypair.publicKey);
        const pubFromPem = node_forge.pki.publicKeyFromPem(pem);

        // Verify that the key material matches the original
        assert.strictEqual(pubFromPem.n.toString(16), keypair.publicKey.n.toString(16));
        assert.strictEqual(pubFromPem.e.toString(16), keypair.publicKey.e.toString(16));

        // Create a PEM with an unsupported header type to trigger the custom error
        const badPem = [
            '-----BEGIN CERTIFICATE-----',
            node_forge.util.encode64('dummy data'),
            '-----END CERTIFICATE-----'
        ].join('\n');

        try {
            node_forge.pki.publicKeyFromPem(badPem);
            // If no error is thrown, the test should fail
            assert.fail('Expected an error due to unsupported PEM header type');
        } catch (e) {
            // The function should throw an Error with a headerType property
            assert(e instanceof Error, 'Thrown object should be an Error');
            assert.strictEqual(e.headerType, 'CERTIFICATE', 'Error should contain the correct headerType');
        }

        done();
    });
});