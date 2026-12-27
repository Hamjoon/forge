let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.RDNAttributesAsArray', function(done) {
    // Build an ASN.1 structure that mimics an RDN with a single attribute:
    //   commonName (OID 2.5.4.3) = "Test"
    const asn1 = node_forge.asn1;
    const oid = '2.5.4.3';
    const valueStr = 'Test';

    // OID ASN.1 object
    const oidObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.OID,
      false,
      asn1.oidToDer(oid).getBytes()
    );

    // PrintableString ASN.1 object for the value
    const valueObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.PRINTABLESTRING,
      false,
      valueStr
    );

    // AttributeTypeAndValue SEQUENCE (type + value)
    const attr = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [oidObj, valueObj]
    );

    // SET containing the attribute (RelativeDistinguishedName)
    const rdnSet = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [attr]
    );

    // RDN is a SET of SETs (the function expects rdn.value to be an array of sets)
    const rdn = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [rdnSet]
    );

    // Simple mock message digest that records updates
    const mockMd = {
      updates: [],
      update: function(data) {
        this.updates.push(data);
      }
    };

    // Call the function under test
    const result = node_forge.pki.RDNAttributesAsArray(rdn, mockMd);

    // Verify the returned array
    assert(Array.isArray(result), 'Result should be an array');
    assert.strictEqual(result.length, 1, 'Result should contain exactly one attribute');

    const attrObj = result[0];
    // Basic fields
    assert.strictEqual(attrObj.type, oid, 'OID should match');
    assert.strictEqual(attrObj.value, valueStr, 'Value should match');
    assert.strictEqual(attrObj.valueTagClass, asn1.Type.PRINTABLESTRING,
      'valueTagClass should be PRINTABLESTRING');

    // Known OID name and short name
    assert.strictEqual(attrObj.name, 'commonName', 'Name should be commonName');
    assert.strictEqual(attrObj.shortName, 'CN', 'Short name should be CN');

    // Verify that the mock message digest received the correct updates
    assert.deepStrictEqual(mockMd.updates, [oid, valueStr],
      'Message digest should have been updated with type and value');

    done();
  });
});