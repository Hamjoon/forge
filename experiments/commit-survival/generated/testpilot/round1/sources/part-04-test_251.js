let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificateExtensionToAsn1', function(done) {
        const asn1 = node_forge.asn1;
        const pki = node_forge.pki;

        // ----- Scenario 1: string value with critical flag -----
        const ext1 = {
            id: '2.5.29.19',          // basicConstraints OID
            critical: true,
            value: 'myStringValue'
        };
        const asn1Ext1 = pki.certificateExtensionToAsn1(ext1);

        // The sequence should contain 3 elements: OID, BOOLEAN, OCTETSTRING
        assert.strictEqual(asn1Ext1.type, asn1.Type.SEQUENCE);
        assert.strictEqual(asn1Ext1.value.length, 3);

        // Verify OID
        const oidDer1 = asn1Ext1.value[0].value; // DER bytes of OID
        const oidStr1 = asn1.derToOid(oidDer1);
        assert.strictEqual(oidStr1, ext1.id);

        // Verify critical BOOLEAN (value 0xFF)
        const boolObj1 = asn1Ext1.value[1];
        assert.strictEqual(boolObj1.type, asn1.Type.BOOLEAN);
        assert.strictEqual(boolObj1.value.charCodeAt(0), 0xFF);

        // Verify OCTETSTRING contains the original string
        const octetObj1 = asn1Ext1.value[2];
        assert.strictEqual(octetObj1.type, asn1.Type.OCTETSTRING);
        assert.strictEqual(octetObj1.value, ext1.value);

        // ----- Scenario 2: ASN.1 value without critical flag -----
        const innerAsn1 = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.NULL,
            false,
            ''
        );
        const ext2 = {
            id: '1.2.3.4',
            // critical omitted (defaults to false)
            value: innerAsn1
        };
        const asn1Ext2 = pki.certificateExtensionToAsn1(ext2);

        // The sequence should contain 2 elements: OID, OCTETSTRING
        assert.strictEqual(asn1Ext2.type, asn1.Type.SEQUENCE);
        assert.strictEqual(asn1Ext2.value.length, 2);

        // Verify OID
        const oidDer2 = asn1Ext2.value[0].value;
        const oidStr2 = asn1.derToOid(oidDer2);
        assert.strictEqual(oidStr2, ext2.id);

        // Verify OCTETSTRING contains DER encoding of inner ASN.1 object
        const octetObj2 = asn1Ext2.value[1];
        assert.strictEqual(octetObj2.type, asn1.Type.OCTETSTRING);
        const expectedDer = asn1.toDer(innerAsn1).getBytes();
        assert.strictEqual(octetObj2.value, expectedDer);

        done();
    });
});