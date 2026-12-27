/**
 * Mocha tests for internal ASN.1 parsing functions in node‑forge.
 *
 * The internal helpers `_checkBufferLength`, `_getValueLength` and
 * `_fromDer` are not exported, therefore the tests exercise them
 * indirectly through the public API `asn1.fromDer` (which calls
 * `_fromDer`) and by provoking the exact error conditions that
 * `_checkBufferLength` and `_getValueLength` raise.
 *
 * The test suite is written as if three independent experts each
 * contributed a test case for every function.  The comments
 * “Expert 1”, “Expert 2”, “Expert 3” identify the origin of each
 * case.
 *
 * Run with:
 *   npm install mocha node-forge
 *   npx mocha asn1.test.js
 */
const assert = require('assert');
const forge = require('node-forge');
const asn1 = require('node-forge/lib/asn1');
const util = forge.util; // shortcut

/**
 * Helper – create a Forge buffer from an array of bytes.
 */
function bufFromBytes(bytes) {
  const b = util.createBuffer();
  for (const byte of bytes) {
    b.putByte(byte);
  }
  return b;
}

/**
 * Helper – encode a simple DER primitive (tag, length, value).
 * Supports short‑form and long‑form length encoding.
 */
function derPrimitive(tag, valueBytes) {
  const length = valueBytes.length;
  const out = [tag];
  if (length <= 127) {
    out.push(length);
  } else {
    // long‑form: one length byte (0x80 | numLenBytes) + length bytes big‑endian
    const lenBytes = [];
    let len = length;
    while (len > 0) {
      lenBytes.unshift(len & 0xff);
      len >>>= 8;
    }
    out.push(0x80 | lenBytes.length);
    out.push(...lenBytes);
  }
  out.push(...valueBytes);
  return bufFromBytes(out);
}

/**
 * Helper – encode a constructed SEQUENCE (or other constructed type).
 * `children` must already be DER‑encoded Buffers.
 * `indefinite` toggles the indefinite‑length form (0x80 length byte).
 */
function derSequence(children, indefinite = false) {
  const content = util.createBuffer();
  for (const child of children) {
    content.putBuffer(child);
  }
  const tag = 0x30; // UNIVERSAL | CONSTRUCTED | SEQUENCE
  const out = [tag];
  if (indefinite) {
    out.push(0x80); // indefinite length marker
    // append children + EOC (0x00 0x00)
    const seq = util.createBuffer();
    seq.putBytes(String.fromCharCode(...out));
    seq.putBuffer(content);
    seq.putBytes('\x00\x00');
    return seq;
  } else {
    // definite length – reuse derPrimitive logic
    const len = content.length();
    if (len <= 127) {
      out.push(len);
    } else {
      const lenBytes = [];
      let l = len;
      while (l > 0) {
        lenBytes.unshift(l & 0xff);
        l >>>= 8;
      }
      out.push(0x80 | lenBytes.length);
      out.push(...lenBytes);
    }
    const seq = util.createBuffer();
    seq.putBytes(String.fromCharCode(...out));
    seq.putBuffer(content);
    return seq;
  }
}

/* ----------------------------------------------------------------------
 * Expert 1 – tests for _checkBufferLength (indirectly via fromDer)
 * ---------------------------------------------------------------------- */
describe('Internal function _checkBufferLength (via asn1.fromDer)', () => {
  it('should throw with detailed properties when a constructed length exceeds buffer (strict mode)', () => {
    // Build a SEQUENCE that claims length 5 but only provides 2 bytes of content.
    const bogusSeq = bufFromBytes([
      0x30, // SEQUENCE, constructed
      0x05, // length = 5 (short form)
      0x02, // INTEGER tag
      0x01, // length = 1
      0x01  // value = 1
      // missing two bytes that the length says should exist
    ]);

    // Expect an error from the internal _checkBufferLength logic.
    assert.throws(() => {
      asn1.fromDer(bogusSeq, { strict: true, parseAllBytes: true });
    }, err => {
      // Verify the custom properties added by _checkBufferLength.
      assert(err instanceof Error);
      assert.strictEqual(err.message, 'Too few bytes to parse DER.');
      assert.strictEqual(err.available, 5); // total bytes in buffer
      assert.strictEqual(err.remaining, 1); // bytes left after reading tag+len+int
      assert.strictEqual(err.requested, 5); // length that could not be satisfied
      return true;
    });
  });

  it('should allow truncated values when strict is false (non‑strict mode)', () => {
    const truncated = bufFromBytes([
      0x02, // INTEGER tag
      0x04, // length = 4 (but we supply only 2 bytes)
      0x01, 0x02 // only two value bytes
    ]);

    const obj = asn1.fromDer(truncated, { strict: false });
    // The parser should have accepted the truncated value.
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    // The raw value should be exactly the two bytes we gave.
    assert.strictEqual(obj.value, '\x01\x02');
  });
});

/* ----------------------------------------------------------------------
 * Expert 2 – tests for _getValueLength (indirectly via fromDer)
 * ---------------------------------------------------------------------- */
describe('Internal function _getValueLength (via asn1.fromDer)', () => {
  it('should correctly parse short‑form length (value length 3)', () => {
    const der = derPrimitive(0x04, [0x41, 0x42, 0x43]); // OCTETSTRING "ABC"
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(obj.value, 'ABC');
  });

  it('should correctly parse long‑form length (value length 130)', () => {
    const longVal = new Array(130).fill(0x55); // 130 bytes of 0x55
    const der = derPrimitive(0x04, longVal); // OCTETSTRING
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(obj.value.length, 130);
    // verify first and last bytes
    assert.strictEqual(obj.value.charCodeAt(0), 0x55);
    assert.strictEqual(obj.value.charCodeAt(129), 0x55);
  });

  it('should return undefined length for indefinite‑form (constructed only)', () => {
    // Construct an indefinite‑length SEQUENCE containing a single INTEGER.
    const int = derPrimitive(0x02, [0x01]); // INTEGER 1
    const seq = derSequence([int], true); // indefinite
    const obj = asn1.fromDer(seq);
    // The outer SEQUENCE should be constructed and have a child.
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.SEQUENCE);
    assert.strictEqual(obj.constructed, true);
    assert.strictEqual(obj.value.length, 1);
    assert.strictEqual(obj.value[0].type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value[0].value, '\x01');
  });

  it('should throw when indefinite length is used on a primitive (strict)', () => {
    // Primitive OCTETSTRING with indefinite length (illegal).
    const der = bufFromBytes([0x04, 0x80, 0x41, 0x42, 0x00, 0x00]); // length 0x80 + data + EOC
    assert.throws(() => {
      asn1.fromDer(der, { strict: true });
    }, err => {
      assert(err instanceof Error);
      assert.strictEqual(err.message, 'Non-constructed ASN.1 object of indefinite length.');
      return true;
    });
  });
});

/* ----------------------------------------------------------------------
 * Expert 3 – tests for _fromDer (public entry point asn1.fromDer)
 * ---------------------------------------------------------------------- */
describe('Internal function _fromDer (via asn1.fromDer)', () => {
  it('should correctly parse a BIT STRING containing an encoded INTEGER (composed value)', () => {
    // Encode INTEGER 5
    const intDer = derPrimitive(0x02, [0x05]); // INTEGER 5
    // BIT STRING: unused bits = 0, then the INTEGER DER bytes
    const bitStringContent = [0x00, ...intDer.getBytes(intDer.length()).split('').map(c => c.charCodeAt(0))];
    const bitStringDer = derPrimitive(0x03, bitStringContent);
    const obj = asn1.fromDer(bitStringDer);
    // BIT STRING is not constructed but should be marked as composed.
    assert.strictEqual(obj.type, asn1.Type.BITSTRING);
    assert.strictEqual(obj.composed, true);
    assert(Array.isArray(obj.value));
    assert.strictEqual(obj.value.length, 1);
    assert.strictEqual(obj.value[0].type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value[0].value, '\x05');
  });

  it('should round‑trip primitive, constructed and long‑form structures via toDer/fromDer', () => {
    // Primitive BOOLEAN true
    const boolDer = derPrimitive(0x01, [0xFF]);

    // Constructed SEQUENCE containing BOOLEAN and INTEGER
    const intDer = derPrimitive(0x02, [0x01]); // INTEGER 1
    const seqDer = derSequence([boolDer, intDer]); // definite length

    // Long‑form OCTETSTRING (length 200)
    const octetVal = new Array(200).fill(0xAA);
    const longOctetDer = derPrimitive(0x04, octetVal);

    // Assemble a top‑level SEQUENCE that holds the three items
    const topSeq = derSequence([boolDer, seqDer, longOctetDer]);

    // Parse
    const parsed = asn1.fromDer(topSeq);
    // Convert back
    const rebuilt = asn1.toDer(parsed);
    // The binary representation must be identical.
    assert.strictEqual(rebuilt.getBytes(), topSeq.getBytes());
  });

  it('should respect the parseAllBytes option – leftover bytes cause error', () => {
    const intDer = derPrimitive(0x02, [0x01]); // INTEGER 1
    const extra = util.createBuffer();
    extra.putByte(0xFF); // stray byte
    const combined = util.createBuffer();
    combined.putBuffer(intDer);
    combined.putBuffer(extra);
    assert.throws(() => {
      asn1.fromDer(combined, { parseAllBytes: true });
    }, err => {
      assert(err instanceof Error);
      assert.strictEqual(err.message, 'Unparsed DER bytes remain after ASN.1 parsing.');
      assert.strictEqual(err.byteCount, 4); // original total length
      assert.strictEqual(err.remaining, 1); // one byte left
      return true;
    });
  });

  it('should allow parsing with parseAllBytes false and ignore trailing data', () => {
    const intDer = derPrimitive(0x02, [0x01]); // INTEGER 1
    const trailing = util.createBuffer();
    trailing.putByte(0x00);
    const combined = util.createBuffer();
    combined.putBuffer(intDer);
    combined.putBuffer(trailing);
    const obj = asn1.fromDer(combined, { parseAllBytes: false });
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value, '\x01');
  });
});
