let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node_forge.asn1.prettyPrint', function (done) {
    // Build a simple ASN.1 structure: SEQUENCE { INTEGER 0x01, OCTET STRING 0xFF }
    const asn1 = node_forge.asn1;

    const seq = asn1.create(
      asn1.Class.UNIVERSAL,          // universal class
      asn1.Type.SEQUENCE,            // SEQUENCE type
      true,                          // constructed
      asn1.Tag.SEQUENCE,             // tag number for SEQUENCE (0x10)
      null,                          // no primitive value for a constructed type
      [                              // children
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.INTEGER,
          false,
          asn1.Tag.INTEGER,         // tag number for INTEGER (0x02)
          String.fromCharCode(0x01) // value = 0x01
        ),
        asn1.create(
          asn1.Class.UNIVERSAL,
          asn1.Type.OCTETSTRING,
          false,
          asn1.Tag.OCTETSTRING,     // tag number for OCTET STRING (0x04)
          String.fromCharCode(0xFF) // value = 0xFF
        )
      ]
    );

    // Run prettyPrint
    const output = asn1.prettyPrint(seq);

    // Verify that the output contains expected type names
    assert.ok(output.includes('SEQUENCE'), 'output should contain SEQUENCE');
    assert.ok(output.includes('INTEGER'), 'output should contain INTEGER');
    assert.ok(output.includes('OCTET STRING'), 'output should contain OCTET STRING');

    // Verify indentation: child lines should start with two spaces
    const lines = output.spl    })
})