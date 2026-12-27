let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.publicKeyFromAsn1', function(done) {
        // Generate a small RSA key pair (synchronous generation is not available, use async)
        node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001}, function(err, keypair) {
            if (err) return done(err);
            const publicKey = keypair.publicKey;

            // Convert the public key to ASN.1 format
            const asn1 = node_forge.pki.publicKeyToAsn1(publicKey);

            // Recreate the public key from the ASN.1 object
            const decodedKey = node_forge.pki.publicKeyFromAsn1(asn1);

            // Verify that the modulus (n) and exponent (e) are identical
            assert.strictEqual(publicKey.n.toString(16), decodedKey.n.toString(16), 'Modulus should match');
            assert.strictEqual(publicKey.e.toString(16), decodedKey.e.toString(16), 'Exponent should match');

            done();
        });
    });
});