let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.pki.distinguishedNameToAsn1', function(done) {
        // Build a simple distinguished name object.
        // The `distinguishedNameToAsn1` helper expects each attribute to have a
        // concrete OID (`type`) – providing it explicitly avoids the internal
        // lookup that was failing (undefined → split).
        const dn = {
            attributes: [
                {
                    // Explicit OID for commonName (2.5.4.3)
                    type: node_forge.pki.oids['commonName'],
                    // Keeping the friendly name for readability (optional)
                    name: 'commonName',
                    value: 'example.com'
                }
            ]
        };

        // Convert to ASN.1
        const asn1 = node_forge.pki.distinguishedNameToAsn1(dn);

        // Verify top‑level is a SEQUENCE
        assert.strictEqual(
            asn1.type,
            node_forge.asn1.Type.SEQUENCE,
            'Top level should be a SEQUENCE'
        );

        // It should contain exactly one SET (one RDN)
        assert.ok(Array.isArray(asn1.value), 'SEQUENCE value should be an array');
        assert.strictEqual(
            asn1.value.length,
            1,
            'There should be one RDN (SET)'
        );

        const rdnSet = asn1.value[0];
        assert.strictEqual(
            rdnSet.type,
            node_forge.asn1.Type.SET,
            'RDN should be a SET'
        );

        // The SET should contain exactly one SEQUENCE (type/value pair)
        assert.ok(Array.isArray(rdnSet.value), 'SET value should be an array');
        assert.strictEqual(
            rdnSet.value.length,
            1,
            'SET should contain one attribute SEQUENCE'
        );

        const attrSeq = rdnSet.value[0];
        assert.strictEqual(
            attrSeq.type,
            node_forge.asn1.Type.SEQUENCE,
            'Attribute should be a SEQUENCE'
        );

        // The attribute SEQUENCE should have two elements: OID and value
        assert.ok(Array.isArray(attrSeq.value), 'Attribute SEQUENCE value should be an array');
        assert.strictEqual(
            attrSeq.value.length,
            2,
            'Attribute SEQUENCE should contain OID and value'
        );

        const oidNode = attrSeq.value[0];
        const valueNode = attrSeq.value[1];

        // Verify OID matches the commonName OID
        const expectedOid = node_forge.pki.oids['commonName'];
        assert.strictEqual(
            oidNode.type,
            node_forge.asn1.Type.OID,
            'First element should be an OID'
        );
        assert.strictEqual(
            oidNode.value,
            expectedOid,
            'OID should match commonName OID'
        );

        // Verify the value string matches what we supplied
        assert.strictEqual(
            valueNode.value,
            'example.com',
            'Attribute value should match the DN value'
        );

        done();
    });
});