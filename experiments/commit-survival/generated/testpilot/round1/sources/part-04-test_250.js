let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.pki.certificateExtensionToAsn1', function(done) {
        // Create a simple extension with a known OID, critical flag and value
        const ext = {
            id: '1.2.3.4',
            critical: true,
            value: 'AB' // ASCII characters, will be encoded as OCTET STRING
        };

        // Convert the extension to ASN.1 using the function under test
        const asn1Ext = node_forge.pki.certificateExtensionToAsn1(ext);

        // Encode the ASN.1 object to DER bytes
        const derBytes = node_forge.asn1.toDer(asn1Ext).getBytes();

        // Helper to turn binary string into hex representation
        const toHex = (bytes) => Buffer.from(bytes, 'binary').toString('hex').toUpperCase();

        // Expected DER encoding (see analysis for construction)
        // 30 0C                ; SEQUENCE, length 12
        //   06 03 2A 03 04     ; OBJECT IDENTIFIER 1.2.3.4
        //   01 01 FF           ; BOOLEAN TRUE (critical)
        //   04 02 41 42        ; OCTET STRING "AB"
        const expectedHex = '300C06032A03040101FF04024142';

        // Compare the actual DER hex with the expected value
        assert.strictEqual(toHex(derBytes), expectedHex, 'DER encoding does not match expected value');

        done();
    });
});