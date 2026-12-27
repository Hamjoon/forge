const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.toDer', function () {
  // No special global setup required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  /**
   * Helper to convert a DER buffer to a hex string for easy comparison.
   */
  function derHex(buf) {
    // forge.util.createBuffer returns a Buffer-like object with .bytes()
    // but toHex we can use bytesToHex directly.
    return node_forge.util.bytesToHex(buf.getBytes());
  }

  it('should encode INTEGER with minimal encoding (strip leading zero)', function () {
    // value = 0x00 0x01 (positive integer with leading zero)
    const intVal = String.fromCharCode(0x00, 0x01);
    const intObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.INTEGER,
      false,
      intVal
    );

    const der = node_forge.asn1.toDer(intObj);
    // Expected DER: 0x02 0x01 0x01
    const expectedHex = '020101';
    assert.strictEqual(derHex(der), expectedHex);
  });

  it('should encode a composed BIT STRING containing a BOOLEAN child', function () {
    // BOOLEAN true child
    const boolVal = String.fromCharCode(0xFF); // true = 0xFF
    const boolObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BOOLEAN,
      false,
      boolVal
    );

    // BIT STRING composed (value is an array of children)
    const bitStringObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,               // not constructed
      [boolObj]            // composed because value is an array
    );

    const der = node_forge.asn1.toDer(bitStringObj);
    // Expected DER:
    // Tag 0x03, Length 0x04, Unused bits 0x00, then BOOLEAN DER (01 01 FF)
    const expectedHex = '0304000101ff';
    assert.strictEqual(derHex(der), expectedHex);
  });

  it('should encode BMPSTRING correctly (2‑byte per character)', function () {
    const bmpVal = 'AB'; // characters A (0x41) and B (0x42)
    const bmpObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BMPSTRING,
      false,
      bmpVal
    );

    const der = node_forge.asn1.toDer(bmpObj);
    // Expected DER: Tag 0x1E, Length 0x04, Value 00 41 00 42
    const expectedHex = '1e0400410042';
    assert.strictEqual(derHex(der), expectedHex);
  });

  it('should use bitStringContents directly when unchanged', function () {
    // raw bit string contents (4 bytes)
    const raw = 'abcd'; // ascii 0x61 0x62 0x63 0x64
    const bitStringObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.BITSTRING,
      false,
      '' // value is ignored when bitStringContents is present
    , { bitStringContents: raw });

    const der = node_forge.asn1.toDer(bitStringObj);
    // Expected DER: Tag 0x03, Length 0x04, then raw bytes
    const expectedHex = '030461626364';
    assert.strictEqual(derHex(der), expectedHex);
  });

  it('should produce long‑form length encoding for values > 127 bytes', function () {
    // Create a 130‑byte OCTETSTRING (type 0x04)
    const longVal = 'a'.repeat(130); // 130 bytes of 0x61
    const octetObj = node_forge.asn1.create(
      node_forge.asn1.Class.UNIVERSAL,
      node_forge.asn1.Type.OCTETSTRING,
      false,
      longVal
    );

    const der = node_forge.asn1.toDer(octetObj);
    // Expected start: Tag 0x04, Length 0x81 0x82 (130 = 0x82, long form with 1 length byte)
    const derBytes = der.getBytes(); // raw string
    const firstThree = node_forge.util.bytesToHex(derBytes.slice(0, 3));
    const expectedStart = '048182';
    assert.strictEqual(firstThree, expectedStart);

    // Verify total length matches expectation (1 tag + 2 length bytes + 130 value bytes)
    assert.strictEqual(derBytes.length, 1 + 2 + 130);
  });
});
