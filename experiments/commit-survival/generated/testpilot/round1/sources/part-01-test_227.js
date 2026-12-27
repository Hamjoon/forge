let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyToRSAPublicKeyPem', function(done) {
        // Generate a small RSA key pair (synchronous)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const publicKey = keypair.publicKey;

        // Expected PEM using the same steps as the implementation
        const asn1Obj = node_forge.pki.publicKeyToRSAPublicKey(publicKey);
        const derBytes = node_forge.asn1.toDer(asn1Obj).getBytes();
        const expectedPem = node_forge.pem.encode(
            { type: 'RSA PUBLIC KEY', body: derBytes },
            { maxline: 64 }
        );

        // Actual PEM from the function under test
        const actualPem = node_forge.pki.publicKeyToRSAPublicKeyPem(publicKey, 64);

        // Verify that the PEM strings are identical
        assert.strictEqual(actualPem, expectedPem, 'PEM output should match the manually encoded value');

        // Additionally, ensure the PEM header/footer are present
        assert.ok(actualPem.startsWith('-----BEGIN RSA PUBLIC KEY-----'), 'PEM should start with correct header');
        assert.ok(actualPem.trim().endsWith('-----END RSA PUBLIC KEY-----'), 'PEM should end with correct footer');

        done();
    });
});