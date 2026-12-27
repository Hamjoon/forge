let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.asn1.create', function(done) {
        // shortcut to the asn1 namespace
        const asn1 = node_forge.asn1;

        // Build a simple SEQUENCE containing an INTEGER and an OCTET STRING
        const integerNode = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.INTEGER,
            false,
            // ASN.1 INTEGER value 1 encoded as a single byte 0x01
            String.fromCharCode(0x01)
        );

        const octetStringNode = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.OCTETSTRING,
            false,
            'test' // raw bytes for the OCTET STRING
        );

        const sequenceNode = asn1.create(
            asn1.Class.UNIVERSAL,
            asn1.Type.SEQUENCE,
            true, // constructed
            [integerNode, octetStringNode]
        );

        // Verify the basic properties of the created nodes
        assert.strictEqual(sequenceNode.tagClass, asn1.Class.UNIVERSAL);
        assert.strictEqual(sequenceNode.type, asn1.Type.SEQUENCE);
        assert.strictEqual(sequenceNode.constructed, true);
        assert.ok(Array.isArray(sequenceNode.value));
        assert.strictEqual(sequenceNode.value.length, 2);

        // Verify child nodes
        const [intChild, octetChild] = sequenceNode.value;
        assert.strictEqual(intChild.type, asn1.Type.INTEGER);
        assert.strictEqual(intChild.constructed, false);
        assert.strictEqual(intChild.value, String.fromCharCode(0x01));

        assert.strictEqual(octetChild.type, asn1.Type.OCTETSTRING);
        assert.strictEqual(octetChild.constructed, false);
        assert.strictEqual(octetChild.value, 'test');

        // Encode to DER and decode back, ensuring the structure is preserved
        const derBytes = asn1.toDer(sequenceNode).getBytes();
        const decodedNode = asn1.fromDer(derBytes);

        // Deep compare the original and decoded structures
        assert.deepStrictEqual(decodedNode, sequenceNode);

        done();
    });
});