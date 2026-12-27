let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.asn1.toDer', function(done) {
        // Create a simple ASN.1 INTEGER with value 42
        const intValue = String.fromCharCode(0x2A); // 42 in hex
        const asn1Obj = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.INTEGER,
            false,
            intValue
        );

        // Convert the ASN.1 object to DER
        const der = node_forge.asn1.toDer(asn1Obj);
        const derBytes = der.getBytes();

        // Expected DER encoding for INTEGER 42: 0x02 0x01 0x2A
        const expected = String.fromCharCode(0x02, 0x01, 0x2A);

        assert.strictEqual(derBytes, expected);
        done();
    });
});