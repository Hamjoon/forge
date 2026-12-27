let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.asn1.validate', function(done) {
        // Create a simple INTEGER ASN.1 object
        const intObj = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.INTEGER,
            false,
            null,
            // value must be a byte string; using a single byte 0x01
            String.fromCharCode(0x01)
        );

        // Positive test: validate against the correct type name
        const ok = node_forge.asn1.validate(intObj, 'INTEGER');
        assert.strictEqual(ok, true, 'INTEGER should validate successfully');

        // Negative test: validate against an incorrect type name
        const errors = [];
        const notOk = node_forge.asn1.validate(intObj, 'SEQUENCE', null, errors);
        assert.strictEqual(notOk, false, 'INTEGER should not validate as SEQUENCE');
        assert.ok(errors.length > 0, 'Errors should be reported for mismatched validation');

        done();
    });
});