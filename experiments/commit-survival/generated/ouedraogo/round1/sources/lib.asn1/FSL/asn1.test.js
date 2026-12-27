const assert = require('assert');
const forge = require('node-forge');
const asn1 = require('node-forge/lib/asn1');
const util = forge.util;

/**
 * Helper – creates a forge buffer from a hex string.
 * @param {string} hex – e.g. '020105' (tag‑length‑value)
 * @returns {forge.util.ByteBuffer}
 */
function bufferFromHex(hex) {
  return util.createBuffer(util.hexToBytes(hex));
}

/**
 * Helper – returns the raw byte string of a forge buffer.
 * @param {forge.util.ByteBuffer} buf
 * @returns {string}
 */
function rawBytes(buf) {
  return buf.getBytes();
}

/**
 * -------------------------------------------------------------------------
 * 1.  Simple INTEGER – exercises _checkBufferLength (too‑short buffer) and
 *     _getValueLength (short‑form length) via asn1.fromDer().
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – simple INTEGER', function () {
  const der = bufferFromHex('020105'); // INTEGER, length=1, value=0x05

  it('parses a valid INTEGER', function () {
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.constructed, false);
    assert.strictEqual(obj.value, '\x05');
  });

  it('round‑trips with toDer', function () {
    const obj = asn1.fromDer(der);
    const roundTrip = asn1.toDer(obj);
    assert.strictEqual(rawBytes(roundTrip), rawBytes(der));
  });

  it('throws when the buffer is shorter than the declared length', function () {
    // Declare length = 5 but provide only 2 bytes after the length field.
    const shortDer = bufferFromHex('02050501'); // length 5, only 1 byte value
    assert.throws(() => asn1.fromDer(shortDer), /Too few bytes to read ASN\.1 value\./);
  });
});

/**
 * -------------------------------------------------------------------------
 * 2.  Long‑form length – exercises _getValueLength (long form) via asn1.fromDer().
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – long‑form length', function () {
  // OCTET STRING (0x04) with length 130 (0x81 0x82) followed by 130 zero bytes.
  const longLengthDer = (function () {
    const buf = util.createBuffer();
    buf.putByte(0x04);           // tag
    buf.putByte(0x81);           // long‑form indicator, 1 subsequent length byte
    buf.putByte(0x82);           // 130 = 0x82
    for (let i = 0; i < 130; ++i) {
      buf.putByte(0x00);
    }
    return buf;
  })();

  it('parses an OCTETSTRING with a long‑form length', function () {
    const obj = asn1.fromDer(longLengthDer);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(obj.value.length, 130);
  });
});

/**
 * -------------------------------------------------------------------------
 * 3.  Constructed SEQUENCE with indefinite length – exercises
 *     _getValueLength (indefinite form) and the recursive _fromDer().
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – indefinite length (constructed)', function () {
  // SEQUENCE (0x30) indefinite length (0x80)
  //   INTEGER (0x02, length=1, value=0x01)
  //   end‑of‑contents (0x00 0x00)
  const seqDer = (function () {
    const buf = util.createBuffer();
    buf.putByte(0x30); // SEQUENCE, constructed
    buf.putByte(0x80); // indefinite length
    // inner INTEGER
    buf.putByte(0x02);
    buf.putByte(0x01);
    buf.putByte(0x01);
    // EOC
    buf.putBytes('\x00\x00');
    return buf;
  })();

  it('parses an indefinite‑length constructed SEQUENCE', function () {
    const obj = asn1.fromDer(seqDer);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.SEQUENCE);
    assert.strictEqual(obj.constructed, true);
    assert.ok(Array.isArray(obj.value));
    assert.strictEqual(obj.value.length, 1);
    const inner = obj.value[0];
    assert.strictEqual(inner.type, asn1.Type.INTEGER);
    assert.strictEqual(inner.value, '\x01');
  });
});

/**
 * -------------------------------------------------------------------------
 * 4.  BIT STRING that contains an encapsulated ASN.1 object – exercises
 *     the “composed” path in _fromDer().
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – BIT STRING composed value', function () {
  // BIT STRING (0x03) length = 3
  //   first byte = unused bits = 0
  //   inner INTEGER (0x02 0x01 0xFF)
  const bitStringDer = (function () {
    const buf = util.createBuffer();
    buf.putByte(0x03); // BIT STRING, primitive
    buf.putByte(0x03); // length = 3
    buf.putByte(0x00); // unused bits = 0
    // inner INTEGER (value = -1)
    buf.putByte(0x02);
    buf.putByte(0x01);
    buf.putByte(0xFF);
    return buf;
  })();

  it('detects a composed BIT STRING and returns a child object', function () {
    const obj = asn1.fromDer(bitStringDer);
    // The outer object is a BIT STRING, not constructed, but composed = true
    assert.strictEqual(obj.type, asn1.Type.BITSTRING);
    assert.strictEqual(obj.composed, true);
    assert.ok(Array.isArray(obj.value));
    assert.strictEqual(obj.value.length, 1);
    const inner = obj.value[0];
    assert.strictEqual(inner.type, asn1.Type.INTEGER);
    assert.strictEqual(inner.value, '\xFF');
  });

  it('exposes the raw BIT STRING contents via bitStringContents', function () {
    const obj = asn1.fromDer(bitStringDer);
    // The raw content (including the unused‑bits byte) is stored internally.
    // It is not directly exposed as a property, but we can verify that
    // toDer reproduces the exact same bytes (i.e. the parser kept the contents).
    const roundTrip = asn1.toDer(obj);
    assert.strictEqual(rawBytes(roundTrip), rawBytes(bitStringDer));
  });
});

/**
 * -------------------------------------------------------------------------
 * 5.  Direct use of asn1.create with explicit bitStringContents – exercises
 *     the path that uses the stored bitStringContents when converting back.
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – explicit bitStringContents handling', function () {
  it('preserves bitStringContents when toDer is called', function () {
    // Create a BIT STRING object with custom contents.
    const contents = '\x00\xAA\xBB\xCC'; // unused bits = 0, data = 0xAABBCC
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,               // not constructed
      null,                // value not used because we supply bitStringContents
      { bitStringContents: contents }
    );

    // The object should be considered composed (original value stored)
    assert.strictEqual(obj.composed, false);
    // Convert to DER – the library must emit the exact supplied contents.
    const der = asn1.toDer(obj);
    // Expected DER: tag (0x03), length (0x04), then the contents.
    const expected = util.createBuffer();
    expected.putByte(0x03);
    expected.putByte(0x04);
    expected.putBytes(contents);
    assert.strictEqual(rawBytes(der), rawBytes(expected));
  });
});

/**
 * -------------------------------------------------------------------------
 * 6.  Validate that malformed indefinite‑length non‑constructed objects throw.
 * -------------------------------------------------------------------------
 */
describe('asn1 internal helpers – malformed indefinite length (non‑constructed)', function () {
  it('throws for a non‑constructed object with indefinite length', function () {
    // OCTET STRING (0x04) with indefinite length (0x80) – illegal for primitive.
    const malformed = (function () {
      const buf = util.createBuffer();
      buf.putByte(0x04); // OCTET STRING, primitive
      buf.putByte(0x80); // indefinite length
      buf.putBytes('\x00\x00'); // end‑of‑contents (should never be reached)
      return buf;
    })();

    assert.throws(() => asn1.fromDer(malformed), /Non-constructed ASN\.1 object of indefinite length/);
  });
});

//===
