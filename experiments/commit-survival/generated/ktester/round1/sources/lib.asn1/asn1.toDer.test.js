const assert = require('assert');
const node_forge = require('node-forge');

const asn1 = node_forge.asn1;
const util = node_forge.util;

/**
 * Helper that returns a hex string for a forge ByteStringBuffer.
 */
function bufHex(buf) {
  return util.bytesToHex(buf.getBytes());
}

/**
 * Helper that creates a DER‑encoded buffer from an ASN.1 object and returns
 * its hex representation.
 */
function derHex(obj) {
  return bufHex(asn1.toDer(obj));
}

describe('asn1.toDer', function () {
  // No global state is required for these tests, but the hooks are kept
  // for completeness and future extensions.
  before(function () { /* nothing to do */ });
  beforeEach(function () { /* nothing to do */ });
  afterEach(function () { /* nothing to do */ });
  after(function () { /* nothing to do */ });

  it('should encode a simple INTEGER correctly', function () {
    // INTEGER value 0x01
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01' // raw bytes for the integer value
    );

    const hex = derHex(intObj);
    // Tag 0x02, length 0x01, value 0x01
    assert.strictEqual(hex, '020101');
  });

  it('should strip unnecessary leading 0x00 from INTEGER encoding', function () {
    // INTEGER value 0x00 0x01 (leading zero is not needed for positive integer)
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x00\x01'
    );

    const hex = derHex(intObj);
    // Expected DER: tag 0x02, length 0x01, value 0x01 (leading 0x00 removed)
    assert.strictEqual(hex, '020101');
  });

  it('should encode a BIT STRING that contains a composed INTEGER', function () {
    // Child INTEGER (value 0x05)
    const childInt = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x05'
    );

    // Parent BIT STRING, composed, containing the child INTEGER.
    // The BIT STRING itself is NOT constructed (constructed flag false) but
    // its value is an array, so toDer will treat it as composed.
    const bitString = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      [childInt] // composed value
    );

    const hex = derHex(bitString);
    // Expected DER:
    //   Tag: 0x03 (BIT STRING)
    //   Length: 1 (unused bits byte) + child DER length (3)
    //   Value: 0x00 (no unused bits) + child DER (02 01 05)
    // => 03 04 00 02 01 05
    assert.strictEqual(hex, '030400020105');
  });

  it('should encode a BMPSTRING with correct UTF‑16BE encoding', function () {
    // BMPSTRING "AB"
    const bmpObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BMPSTRING,
      false,
      'AB' // JavaScript string; each char will be turned into two bytes
    );

    const hex = derHex(bmpObj);
    // Tag 0x1E (BMPSTRING), length 0x04, value: 00 41 00 42
    assert.strictEqual(hex, '1e0400410042');
  });

  it('should encode a constructed SEQUENCE of two INTEGERs', function () {
    const int1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const int2 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x02'
    );

    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,               // constructed flag true for SEQUENCE
      [int1, int2]       // composed children
    );

    const hex = derHex(seq);
    // Expected DER:
    //   Tag: 0x30 (UNIVERSAL | SEQUENCE, constructed)
    //   Length: length of children (3+3 = 6)
    //   Value: 02 01 01 02 01 02
    // => 30 06 02 01 01 02 01 02
    assert.strictEqual(hex, '3006020101020102');
  });
});
