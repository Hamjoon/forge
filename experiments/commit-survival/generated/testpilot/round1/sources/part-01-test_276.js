let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
  it('test node-forge.asn1.prettyPrint', function(done) {
    // Create an ASN.1 INTEGER object representing the value 256.
    // DER encoding for 256 is 0x01 0x00.
    const intBytes = String.fromCharCode(0x01, 0x00);
    const intObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      intBytes
    );

    // Run prettyPrint on the object.
    const output = node_forge.asn1.prettyPrint(intObj);

    // Expected output format (no leading newline, default indentation = 2).
    const expected = 'Tag: Universal:2 (Integer)\nConstructed: false\nValue: 256';

    // Verify that the pretty‑printed string matches the expectation.
    assert.strictEqual(output, expected);
    done();
  });
});