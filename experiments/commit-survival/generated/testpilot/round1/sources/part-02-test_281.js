let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.fromDer', function(done) {
        // Create a simple ASN.1 INTEGER with value 10 (0x0A)
        const intObj = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.INTEGER,
            false,
            node_forge.util.hexToBytes('0A')
        );

        // Encode the ASN.1 object to DER (binary string)
        const derBytes = node_forge.asn1.toDer(intObj).getBytes();

        // Decode the DER back to an ASN.1 object using fromDer
        const decodedObj = node_forge.asn1.fromDer(derBytes);

        // Verify that the decoded object matches the original
        assert.strictEqual(decodedObj.type, intObj.type, 'type should match');
        assert.strictEqual(decodedObj.tagClass, intObj.tagClass, 'tagClass should match');
        assert.strictEqual(decodedObj.constructed, intObj.constructed, 'constructed flag should match');
        assert.strictEqual(decodedObj.value, intObj.value, 'value should match');

        done();
    });
});