let mocha = require('mocha');
let assert = require('assert');
let forge = require('node-forge');   // use the forge namespace

describe('test node_forge', function () {
  it('test node_forge.asn1.derToOid', function (done) {
    // DER encoding of OID 1.2.840.113549.1.1.5 (sha1WithRSAEncryption)
    const derBuffer = Buffer.from([
      0x2A, 0x86, 0x48, 0x86, 0xF7, 0x0D, 0x01, 0x01, 0x05
    ]);

    // Convert the Node.js Buffer to a binary string that forge expects
    const derBinaryString = derBuffer.toString('binary');

    // Use forge's ASN.1 helper to decode the OID
    const oid = forge.asn1.derToOid(derBinaryString);

    assert.strictEqual(oid, '1.2.840.113549.1.1.5');
    done();
  });
});