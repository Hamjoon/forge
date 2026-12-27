let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.pki.publicKeyToRSAPublicKey', function (done) {
        // Generate a small RSA key pair (self‑contained, no external files)
        const keypair = node_forge.pki.rsa.generateKeyPair({ bits: 512, e: 0x10001 });
        const originalPublicKey = keypair.publicKey;

        // -----------------------------------------------------------------
        // 1️⃣  Convert the RSA public key to a *generic* public‑key object.
        //     The `publicKeyToRSAPublicKey` helper works on a generic key
        //     (e.g. one obtained from a certificate), not on the raw RSA
        //     key that `generateKeyPair` returns.
        // -----------------------------------------------------------------
        // a) Export the RSA key to PEM
        const pem = node_forge.pki.publicKeyToPem(originalPublicKey);
        // b) Import the PEM back – this yields a generic public‑key object
        const genericPublicKey = node_forge.pki.publicKeyFromPem(pem);

        // -----------------------------------------------------------------
        // 2️⃣  Now perform the conversion back to an RSA key.
        // -----------------------------------------------------------------
        const rsaPublicKey = node_forge.pki.publicKeyToRSAPublicKey(genericPublicKey);

        // Verify that the conversion returned a key object with n & e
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