let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.privateKeyFromAsn1', function(done) {
        // Generate a small RSA key pair (synchronous for test simplicity)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});
        const privateKey = keypair.privateKey;

        // Convert the private key to ASN.1 format
        const asn1Obj = node_forge.pki.privateKeyToAsn1(privateKey);

        // Recreate the private key from the ASN.1 object
        const recreatedKey = node_forge.pki.privateKeyFromAsn1(asn1Obj);

        // Helper to compare big integers as hex strings
        const compareBigInt = (a, b, name) => {
            assert.strictEqual(
                a.toString(16),
                b.toString(16),
                `${name} does not match`
            );
        };

        // Verify that all key components match
        compareBigInt(privateKey.n, recreatedKey.n, 'modulus (n)');
        compareBigInt(privateKey.e, recreatedKey.e, 'public exponent (e)');
        compareBigInt(privateKey.d, recreatedKey.d, 'private exponent (d)');
        compareBigInt(privateKey.p, recreatedKey.p, 'prime1 (p)');
        compareBigInt(privateKey.q, recreatedKey.q, 'prime2 (q)');
        compareBigInt(privateKey.dP, recreatedKey.dP, 'exponent1 (dP)');
        compareBigInt(privateKey.dQ, recreatedKey.dQ, 'exponent2 (dQ)');
        compareBigInt(privateKey.qInv, recreatedKey.qInv, 'coefficient (qInv)');

        done();
    });
});