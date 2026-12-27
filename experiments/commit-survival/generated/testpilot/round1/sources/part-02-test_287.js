let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.asn1 integer DER encoding (full TLV)', function (done) {
    const asn1 = node_forge.asn1;

    const testCases = [
      // value, expected DER hex (tag 0x02, length, value)
      { value: 0,      expected: '020100' }, // 0x02 0x01 0x00
      { value: 12345,  expected: '02023039' }, // 0x02 0x02 0x30 0x39
      { value: -1,     expected: '0201ff' }, // 0x02 0x01 0xff
      { value: 128,    expected: '02020080' }, // high‑bit set, needs leading 0x00
      { value: -128,   expected: '020180' } // negative single‑byte value
    ];

    testCases.forEach(({ value, expected }) => {
      // Build an ASN.1 INTEGER node and then DER‑encode the whole TLV.
      const integerNode = asn1.create(
        asn1.Class.UNIVERSAL,
        asn1.Type.INTEGER,
        false,
        String(value)               // integer value as a string (works for negative numbers)
      );

      const der = asn1.toDer(integerNode); // ByteBuffer containing full DER (tag+len+value)
      const hex = der.toHex();

      assert.strictEqual(hex, expected, `DER encoding for ${value}`);
    });

    done();
  });
});