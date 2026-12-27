let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.asn1.prettyPrint', function(done) {
        // Build a simple ASN.1 structure: SEQUENCE { INTEGER 0x01, OCTET STRING 0xFF }
        const asn1Obj = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.SEQUENCE,
            true,
            [],
            [
                node_forge.asn1.create(
                    node_forge.asn1.Class.UNIVERSAL,
                    node_forge.asn1.Type.INTEGER,
                    false,
                    0x02,
                    String.fromCharCode(0x01)
                ),
                node_forge.asn1.create(
                    node_forge.asn1.Class.UNIVERSAL,
                    node_forge.asn1.Type.OCTETSTRING,
                    false,
                    0x04,
                    String.fromCharCode(0xFF)
                )
            ]
        );

        // Run prettyPrint
        const output = node_forge.asn1.prettyPrint(asn1Obj);

        // Verify that the output contains expected type names
        assert.ok(output.includes('SEQUENCE'), 'output should contain SEQUENCE');
        assert.ok(output.includes('INTEGER'), 'output should contain INTEGER');
        assert.ok(output.includes('OCTET STRING'), 'output should contain OCTET STRING');

        // Verify indentation: child lines should start with two spaces
        const lines = output.spl    })
})