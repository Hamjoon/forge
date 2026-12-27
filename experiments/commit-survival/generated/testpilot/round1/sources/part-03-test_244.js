let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.toDer', function(done) {
    // Create a simple ASN.1 INTEGER with the value 42 (0x2A)
    const asn1 = node_forge.asn1;
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      String.fromCharCode(0x2A) // value bytes for 42
    );

    // Convert to DER and get the binary string
    const der = asn1.toDer(intObj).getBytes();

    // Expected DER encoding: 0x02 (INTEGER tag) 0x01 (length) 0x2A (value)
    const expected = "\x02\x01\x2A";

    assert.strictEqual(der, expected);
    done();
  });
});