let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.pem.decode', function (done) {
        // Generate a small RSA key pair (synchronous)
        let keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });

        // Convert the private key to PEM format
        let pem = node_forge.pki.privateKeyToPem(keypair.privateKey);

        // Decode the PEM string
        let decoded = node_forge.pem.decode(pem);

        // Verify the decode result
        assert(Array.isArray(decoded), 'decoded result should be an array');
        assert.strictEqual(decoded.length, 1, 'decoded array should contain exactly one entry');

        // The PEM type for a private RSA key is "RSA PRIVATE KEY".
        // Adjust the test to check for this value (or accept both forms if needed).
        const expectedTypes = ['PRIVATE KEY', 'RSA PRIVATE KEY'];
        assert(
            expectedTypes.includes(decoded[0].type),
            `PEM type should be one of ${expectedTypes.join(' or ')}, got '${decoded[0].type}'`
        );

        assert(
            decoded[0].body && decoded[0].body.length > 0,
            'PEM body should be non‑empty'
        );

        done();
    });
});