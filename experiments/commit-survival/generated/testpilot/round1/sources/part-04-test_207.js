let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.CRIAttributesAsArray', function(done) {
    const asn1 = node_forge.asn1;
    const pki = node_forge.pki;

    // ----- 1. Simple attribute: commonName -----
    // Use the high‑level helpers to build a correct attribute ASN.1 structure.
    const cnAttr = pki.createAttribute({
      name: 'commonName',
      value: 'Test CN'
    });
    const cnSeq = pki.attributeToAsn1(cnAttr);

    // ----- 2. Extension request attribute -----
    const basicConstraintsExt = {
      id: '2.5.29.19',          // basicConstraints OID
      critical: true,
      cA: true
    };

    // Build the extensionRequest attribute using the helper – this guarantees the
    // exact ASN.1 layout that `pki.CRIAttributesAsArray` expects.
    const extReqAttr = pki.createAttribute({
      name: 'extensionRequest',
      extensions: [basicConstraintsExt]
    });
    const extReqSeq = pki.attributeToAsn1(extReqAttr);

    // Assemble the attribute array as expected by the function
    const attributes = [cnSeq, extReqSeq];

    // Call the function under test
    const result = pki.CRIAttributesAsArray(attributes);

    // ----- Assertions for commonName attribute -----
    assert.strictEqual(result.length, 2, 'Result should contain two attribute objects');

    const cnResult = result[0];
    assert.strictEqual(cnResult.type, pki.oids['commonName'], 'CN attribute OID should match');
    assert.strictEqual(cnResult.value, 'Test CN', 'CN attribute value should be the string we set');
    assert.strictEqual(cnResult.valueTagClass, asn1.Type.UTF8STRING, 'CN value tag should be UTF8STRING');
    assert.strictEqual(cnResult.name, 'commonName', 'CN attribute name should be resolved');
    assert.strictEqual(cnResult.shortName, 'CN', 'CN attribute shortName should be resolved');

    // ----- Assertions for extensionRequest attribute -----
    const extResult = result[1];
    assert.strictEqual(extResult.type, pki.oids['extensionRequest'], 'ExtensionRequest OID should match');
    assert.ok(Array.isArray(extResult.extensions), 'extensions property should be an array');
    assert.strictEqual(extResult.extensions.length, 1, 'Should contain one parsed extension');

    const parsedExt = extResult.extensions[0];
    assert.strictEqual(parsedExt.id, basicConstraintsExt.id, 'Parsed extension OID should match');
    assert.strictEqual(parsedExt.critical, true, 'Parsed extension critical flag should be true');
    assert.strictEqual(parsedExt.cA, true, 'Parsed basicConstraints.cA should be true');

    done();
  });
});