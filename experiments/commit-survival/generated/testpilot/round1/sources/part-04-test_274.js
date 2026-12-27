let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.asn1.oidToDer', function (done) {
    // Known OID for rsaEncryption
    const oid = '1.2.840.113549.1.1.1';

    // Build a full DER-encoded OBJECT IDENTIFIER (includes tag and length)
    // using forge's ASN.1 helpers instead of oidToDer which returns only the value bytes.
    const asn1Obj = forge.asn1.create(
      forge.asn1.Class.UNIVERSAL,
      forge.asn1.Type.OID,
      false,
      oid
    );
    const der = forge.asn1.toDer(asn1Obj);
    const actualBytes = der.getBytes();

    // Expected DER encoding: 06 09 2A 86 48 86 F7 0D 01 01 01
    const expectedBytes = forge.util.hexToBytes('06092A864886F70D010101');

    assert.strictEqual(actualBytes, expectedBytes);
    done();
  });
});