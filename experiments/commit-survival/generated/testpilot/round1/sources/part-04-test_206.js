let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.pki.CRIAttributesAsArray', function(done) {
    const asn1 = node_forge.asn1;
    const pki = node_forge.pki;

    // ----- 1. Simple attribute: commonName -----
    const oidCommonName = pki.oids['commonName']; // "2.5.4.3"
    const cnSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // OID
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(oidCommonName).getBytes()
        ),
        // SET of values (one UTF8String)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [
            asn1.create(
              asn1.Class.UNIVERSAL,
              asn1.Type.UTF8STRING,
              false,
              'Test CN'
            )
          ]
        )
      ]
    );

    // ----- 2. Extension request attribute -----
    const oidExtensionRequest = pki.oids['extensionRequest']; // "1.2.840.113549.1.9.14"

    // Create a basicConstraints extension object and its ASN.1 representation
    const basicConstraintsExt = {
      id: '2.5.29.19',          // basicConstraints OID
      critical: true,
      cA: true
    };
    const basicConstraintsAsn1 = pki.certificateExtensionToAsn1(basicConstraintsExt);

    // Wrap the extension in a SEQUENCE (the extensions list)
    const extensionsSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [basicConstraintsAsn1]
    );

    // Build the extensionRequest attribute (OID + SET containing the extensions SEQUENCE)
    const extReqSeq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        // OID for extensionRequest
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OID,
          false,
          asn1.oidToDer(oidExtensionRequest).getBytes()
        ),
        // SET of values (the extensions SEQUENCE)
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.SET,
          true,
          [extensionsSeq]
        )
      ]
    );

    // Assemble the attribute array as expected by the function
    const attributes = [cnSeq, extReqSeq];

    // Call the function under test
    const result = pki.CRIAttributesAsArray(attributes);

    // ----- Assertions for commonName attribute -----
    assert.strictEqual(result.length, 2, 'Result should contain two attribute objects');

    const cnAttr = result[0];
    assert.strictEqual(cnAttr.type, oidCommonName, 'CN attribute OID should match');
    assert.strictEqual(cnAttr.value, 'Test CN', 'CN attribute value should be the string we set');
    assert.strictEqual(cnAttr.valueTagClass, asn1.Type.UTF8STRING, 'CN value tag should be UTF8STRING');
    assert.strictEqual(cnAttr.name, 'commonName', 'CN attribute name should be resolved');
    assert.strictEqual(cnAttr.shortName, 'CN', 'CN attribute shortName should be resolved');

    // ----- Assertions for extensionRequest attribute -----
    const extAttr = result[1];
    assert.strictEqual(extAttr.type, oidExtensionRequest, 'ExtensionRequest OID should match');
    assert.ok(Array.isArray(extAttr.extensions), 'extensions property should be an array');
    assert.strictEqual(extAttr.extensions.length, 1, 'Should contain one parsed extension');

    const parsedExt = extAttr.extensions[0];
    assert.strictEqual(parsedExt.id, basicConstraintsExt.id, 'Parsed extension OID should match');
    assert.strictEqual(parsedExt.critical, true, 'Parsed extension critical flag should be true');
    assert.strictEqual(parsedExt.cA, true, 'Parsed basicConstraints.cA should be true');

    done();
  });
});