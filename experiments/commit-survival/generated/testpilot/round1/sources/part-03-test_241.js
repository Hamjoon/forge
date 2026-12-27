let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
  it('test node-forge.asn1.toDer', function(done) {
    const asn1 = node_forge.asn1;
    const util = node_forge.util;

    // 1. Simple INTEGER 0x01  => 02 01 01
    const int1 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      String.fromCharCode(0x01));
    const derInt1 = asn1.toDer(int1).getBytes();
    assert.strictEqual(util.bytesToHex(derInt1), '020101');

    // 2. INTEGER with leading zero that should be stripped (0x00 0x7F) => 02 01 7F
    const intLeadingZero = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      String.fromCharCode(0x00, 0x7F));
    const derIntLeadingZero = asn1.toDer(intLeadingZero).getBytes();
    assert.strictEqual(util.bytesToHex(derIntLeadingZero), '02017f');

    // 3. Constructed SEQUENCE of two INTEGERs (0x01 and 0x02)
    // Expected DER: 30 06 02 01 01 02 01 02
    const int2 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false,
      String.fromCharCode(0x02));
    const seq = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true,
      [int1, int2]);
    const derSeq = asn1.toDer(seq).getBytes();
    assert.strictEqual(util.bytesToHex(derSeq), '3006020101020102');

    // 4. Long‑form length: OCTET STRING with 200 bytes of 0x41 ('A')
    // Expected DER: 04 81 C8 <200×0x41>
    const longContent = 'A'.repeat(200); // 0x41 repeated
    const octet = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false,
      longContent);
    const derOctet = asn1.toDer(octet).getBytes();
    const expectedOctetHex = '04' + '81' + 'c8' +
      Buffer.from(longContent, 'binary').toString('hex');
    assert.strictEqual(util.bytesToHex(derOctet), expectedOctetHex);

    // 5. BIT STRING using bitStringContents directly
    // Expected DER: 03 02 00 AA
    const bitStringObj = {
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.BITSTRING,
      constructed: false,
      composed: false,
      value: '',
      bitStringContents: String.fromCharCode(0x00, 0xAA) // unused bits = 0, data = 0xAA
    };
    const derBitString = asn1.toDer(bitStringObj).getBytes();
    assert.strictEqual(util.bytesToHex(derBitString), '030200aa');

    done();
  });
});