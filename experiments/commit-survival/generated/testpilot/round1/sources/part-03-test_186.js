let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyToRSAPublicKey', function(done) {
        // Generate a small RSA key pair (self‑contained, no external files)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const originalPublicKey = keypair.publicKey;

        // Convert the generic public key to an RSA public key
        const rsaPublicKey = node_forge.pki.publicKeyToRSAPublicKey(originalPublicKey);

        // Verify that the conversion preserved the key material
        assert(rsaPublicKey, 'Conversion should return a key object');
        assert(rsaPublicKey.n && rsaPublicKey.e, 'RSA key should have modulus (n) and exponent (e)');

        // Compare modulus and exponent with the original key
        assert.strictEqual(
            rsaPublicKey.n.toString(16),
            originalPublicKey.n.toString(16),
            'Modulus (n) should be identical after conversion'
        );
        assert.strictEqual(
            rsaPublicKey.e.toString(16),
            originalPublicKey.e.toString(16),
            'Exponent (e) should be identical after conversion'
        );

        done();
    });
});