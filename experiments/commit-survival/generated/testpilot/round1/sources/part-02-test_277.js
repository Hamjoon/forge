let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.fromDer', function(done) {
        // Create a simple ASN.1 NULL object
        const asn1 = node_forge.asn1;
        const nullNode = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, '');

        // Encode the ASN.1 object to DER (binary string)
        const derBytes = asn1.toDer(nullNode).getBytes();

        // Decode the DER back to an ASN.1 object
        const decodedNode = asn1.fromDer(derBytes);

        // Verify that the decoded object matches the original
        assert.deepStrictEqual(decodedNode, nullNode, 'Decoded ASN.1 NULL does not match the original');

        done();
    });
});