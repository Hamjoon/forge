let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.publicKeyToSubjectPublicKeyInfo', function(done) {
        // Generate a small RSA key pair (fast for unit tests)
        const keypair = node_forge.pki.rsa.generateKeyPair({bits: 512, e: 0x10001});

        // Convert the public key to a SubjectPublicKeyInfo ASN.1 object
        const spki = node_forge.pki.publicKeyToSubjectPublicKeyInfo(keypair.publicKey);
        assert.ok(spki, 'SubjectPublicKeyInfo should be created');

        // Encode the ASN.1 object to DER, then decode it back
        const derBytes = node_forge.asn1.toDer(spki).getBytes();
        const decodedAsn1 = node_forge.asn1.fromDer(derBytes);

        // Recreate the public key from the ASN.1 structure
        const recoveredPublicKey = node_forge.pki.publicKeyFromAsn1(decodedAsn1);

        // Verify that the recovered key matches the original
        assert.strictEqual(
            recoveredPublicKey.n.toString(16),
            keypair.publicKey.n.toString(16),
            'Modulus should be identical'
        );
        assert.strictEqual(
            recoveredPublicKey.e.toString(16),
            keypair.publicKey.e.toString(16),
            'Exponent should be identical'
        );

        done();
    });
});