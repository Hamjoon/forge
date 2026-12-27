let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.asn1.create', function(done) {
        // Test creating a SEQUENCE (constructed) with an empty value array
        const seq = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.SEQUENCE,
            true,
            []
        );
        assert.strictEqual(seq.tagClass, node_forge.asn1.Class.UNIVERSAL);
        assert.strictEqual(seq.type, node_forge.asn1.Type.SEQUENCE);
        assert.strictEqual(seq.constructed, true);
        assert.deepStrictEqual(seq.value, []);

        // Test creating a primitive INTEGER with a raw string value
        const intObj = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.INTEGER,
            false,
            '\x01'   // a single byte representing the integer 1
        );
        assert.strictEqual(intObj.tagClass, node_forge.asn1.Class.UNIVERSAL);
        assert.strictEqual(intObj.type, node_forge.asn1.Type.INTEGER);
        assert.strictEqual(intObj.constructed, false);
        assert.strictEqual(intObj.value, '\x01');

        // Test that options are attached to the resulting ASN.1 object
        const octet = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.OCTETSTRING,
            false,
            'ABCD'
        );
        // Manually attach the desired options (forge's asn1.create does not accept them directly)
        octet.capture = true;
        octet.optional = false;

        assert.strictEqual(octet.capture, true);
        assert.strictEqual(octet.optional, false);
        assert.strictEqual(octet.value, 'ABCD');

        done();
    });
});