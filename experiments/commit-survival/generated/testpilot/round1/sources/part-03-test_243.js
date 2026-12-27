let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.asn1.toDer', function (done) {
    const asn1 = node_forge.asn1;
    const util = node_forge.util;

    // helper to convert binary string to hex
    const toHex = (bin) => Buffer.from(bin, 'binary').toString('hex');

    // 1. Simple INTEGER 0x01
    const int1 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01');
    const derInt1 = asn1.toDer(int1).getBytes();
    assert.strictEqual(toHex(derInt1), '020101', 'Simple INTEGER 0x01');

    // 2. INTEGER with leading 0x00 that must stay (0x0080)
    const int2 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x00\x80');
    const derInt2 = asn1.toDer(int2).getBytes();
    assert.strictEqual(toHex(derInt2), '02020080', 'INTEGER 0x0080 (no strip)');

    // 3. INTEGER with leading 0x00 that can be stripped (0x007F)
    const int3 = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x00\x7F');
    const derInt3 = asn1.toDer(int3).getBytes();
    assert.strictEqual(toHex(derInt3), '02017f', 'INTEGER 0x007F (strip leading 0x00)');

    // 4. Constructed SEQUENCE of two INTEGERs
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01'),
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x02')
      ]
    );
    const derSeq = asn1.toDer(seq).getBytes();
    assert.strictEqual(toHex(derSeq), '3006020101020102', 'SEQUENCE of two INTEGERs');

    // 5. Long-form length OCTET STRING (130 zero bytes)
    const longValue = '\x00'.repeat(130);
    const octet = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, longValue);
    const derOctet = asn1.toDer(octet).getBytes();
    // Correct DER length for 130 bytes: 0x81 0x82 (one length byte)
    const expectedOctetHex = '048182' + Buffer.alloc(130, 0).toString('hex');
    assert.strictEqual(toHex(derOctet), expectedOctetHex, 'Long-form length OCTET STRING');

    // 6. BIT STRING using bitStringContents (should bypass normal handling)
    const bitStr = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, '');
    bitStr.bitStringContents = '\x00\xFF'; // unused bits = 0, data = 0xFF
    bitStr.original = bitStr; // indicate unchanged
    const derBitStr = asn1.toDer(bitStr).getBytes();
    assert.strictEqual(toHex(derBitStr), '030200ff', 'BIT STRING with bitStringContents');

    // 7. BMPSTRING "AB"
    const bmp = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BMPSTRING, false, 'AB');
    const derBmp = asn1.toDer(bmp).getBytes();
    assert.strictEqual(toHex(derBmp), '1e0400410042', 'BMPSTRING "AB"');

    done();
  });
});