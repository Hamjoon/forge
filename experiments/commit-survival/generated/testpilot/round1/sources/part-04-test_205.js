let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.pki.CRIAttributesAsArray', function(done) {
        // Prepare a sample attributes object
        const attrs = {
            challengePassword: 'secret123',
            unstructuredName: 'Test Name'
        };

        // Call the function under test
        const result = node_forge.pki.CRIAttributesAsArray(attrs);

        // Verify that we get exactly two attribute objects
        assert.strictEqual(result.length, 2, 'Result should contain two attributes');

        // Verify the first attribute (challengePassword)
        assert.strictEqual(
            result[0].type,
            node_forge.pki.oids.challengePassword,
            'First attribute type should be challengePassword OID'
        );
        assert.strictEqual(
            result[0].value.value,
            attrs.challengePassword,
            'First attribute value should match the supplied challengePassword'
        );

        // Verify the second attribute (unstructuredName)
        assert.strictEqual(
            result[1].type,
            node_forge.pki.oids.unstructuredName,
            'Second attribute type should be unstructuredName OID'
        );
        assert.strictEqual(
            result[1].value.value,
            attrs.unstructuredName,
            'Second attribute value should match the supplied unstructuredName'
        );

        // Ensure that an empty or missing attributes object yields an empty array
        const emptyResult = node_forge.pki.CRIAttributesAsArray({});
        assert.deepStrictEqual(emptyResult, [], 'Empty attributes should produce an empty array');

        done();
    });
});