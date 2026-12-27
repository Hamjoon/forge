let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.asn1.copy', function(done) {
        // Create an original ASN.1 structure (a SEQUENCE with an INTEGER and a UTF8String)
        const original = node_forge.asn1.create(
            node_forge.asn1.Class.UNIVERSAL,
            node_forge.asn1.Type.SEQUENCE,
            true,
            [
                node_forge.asn1.create(
                    node_forge.asn1.Class.UNIVERSAL,
                    node_forge.asn1.Type.INTEGER,
                    false,
                    node_forge.util.hexToBytes('01')
                ),
                node_forge.asn1.create(
                    node_forge.asn1.Class.UNIVERSAL,
                    node_forge.asn1.Type.UTF8STRING,
                    false,
                    'test'
                )
            ]
        );

        // Perform a deep copy
        const copy = node_forge.asn1.copy(original);

        // Verify top‑level properties are identical
        assert.strictEqual(copy.type, original.type);
        assert.strictEqual(copy.tagClass, original.tagClass);
        assert.strictEqual(copy.constructed, original.constructed);
        assert.strictEqual(copy.value.length, original.value.length);

        // Verify each child node is copied correctly
        for (let i = 0; i < copy.value.length; ++i) {
            const origChild = original.value[i];
            const copyChild = copy.value[i];
            assert.strictEqual(copyChild.type, origChild.type);
            assert.strictEqual(copyChild.tagClass, origChild.tagClass);
            assert.strictEqual(copyChild.constructed, origChild.constructed);
            assert.strictEqual(copyChild.value, origChild.value);
        }

        // Mutate the copy and ensure the original remains unchanged (deep copy test)
        copy.value[0].value = node_forge.util.hexToBytes('02');
        assert.notStrictEqual(copy.value[0].value, original.value[0].value);

        // Add a new child to the copy and verify the original is unaffected
        copy.value.push(
            node_forge.asn1.create(
                node_forge.asn1.Class.UNIVERSAL,
                node_forge.asn1.Type.NULL,
                false,
                ''
            )
        );
        assert.strictEqual(original.value.length, 2);
        assert.strictEqual(copy.value.length, 3);

        done();
    });
});