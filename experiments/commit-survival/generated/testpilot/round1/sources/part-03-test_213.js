let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.certificateExtensionsFromAsn1', function(done) {
        // Build a simple BasicConstraints extension in ASN.1 form.
        const asn1 = node_forge.asn1;

        // BasicConstraints ::= SEQUENCE { cA BOOLEAN DEFAULT FALSE, pathLenConstraint INTEGER OPTIONAL }
        const basicConstraints = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
                // cA = TRUE
                asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false, true)
            ]
        );

        // DER‑encode the inner BasicConstraints value.
        const bcDer = asn1.toDer(basicConstraints).getBytes();

        // Extension ::= SEQUENCE { extnID OBJECT IDENTIFIER, critical BOOLEAN DEFAULT FALSE, extnValue OCTET STRING }
        const extension = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [
                // extnID = 2.5.29.19 (basicConstraints)
                asn1.create(
                    asn1.Class.UNIVERSAL,
                    asn1.Type.OID,
                    false,
                    asn1.oidToDer('2.5.29.19').getBytes()
                ),
                // critical omitted (defaults to FALSE)
                // extnValue = OCTET STRING containing the DER of BasicConstraints
                asn1.create(
                    asn1.Class.UNIVERSAL,
                    asn1.Type.OCTETSTRING,
                    false,
                    bcDer
                )
            ]
        );

        // Extensions ::= SEQUENCE OF Extension
        const extensionsAsn1 = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true,
            [extension]
        );

        // Invoke the function under test.
        const result = node_forge.pki.certificateExtensionsFromAsn1(extensionsAsn1);

        // Verify the parsed extension.
        assert.strictEqual(Array.isArray(result), true);
        assert.strictEqual(result.length, 1);
        const ext = result[0];
        assert.strictEqual(ext.id, '2.5.29.19');
        assert.strictEqual(ext.cA, true);

        done();
    });
});