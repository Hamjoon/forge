let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.ed25519.publicKeyFromAsn1', function(done) {
        const forge = node_forge;

        // 32‑byte Ed25519 public key (hex string → binary)
        const publicKeyHex = '3b6a27bccebfb5e5c5e8f7ff7f6ba5e6c2d5f8a9b1c2d3e4f5a6b7c8d9e0f1a2';
        const publicKeyBytes = forge.util.hexToBytes(publicKeyHex); // binary string

        // Build SubjectPublicKeyInfo ASN.1 structure for Ed25519
        const asn1 = forge.asn1.create(
            forge.asn1.Class.UNIVERSAL,
            forge.asn1.Type.SEQUENCE,
            true,
            [
                // AlgorithmIdentifier
                forge.asn1.create(
                    forge.asn1.Class.UNIVERSAL,
                    forge.asn1.Type.SEQUENCE,
                    true,
                    [
                        // algorithm OID = 1.3.101.112 (Ed25519)
                        forge.asn1.create(
                            forge.asn1.Class.UNIVERSAL,
                            forge.asn1.Type.OID,
                            false,
                            forge.oids.EdDSA25519
                        )
                        // No parameters for Ed25519 per RFC 8410
                    ]
                ),
                // subjectPublicKey BIT STRING (0 unused bits + key bytes)
                forge.asn1.create(
                    forge.asn1.Class.UNIVERSAL,
                    forge.asn1.Type.BITSTRING,
                    false,
                    String.fromCharCode(0) + publicKeyBytes
                )
            ]
        );

        // Invoke the function under test
        const result = forge.pki.ed25519.publicKeyFromAsn1(asn1);

        // Verify the result is a Node Buffer containing the original key bytes
        assert(Buffer.isBuffer(result), 'Result should be a Buffer');
        assert.strictEqual(result.length, publicKeyBytes.length, 'Buffer length should match key length');
        assert.strictEqual(result.toString('binary'), publicKeyBytes, 'Buffer contents should equal the public key bytes');

        done();
    });
});