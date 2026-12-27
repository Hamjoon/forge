/**
 * Comprehensive Mocha tests for node-forge's lib/asn1.js
 *
 * The tests cover:
 *  - Exported public API (signatures & basic behavior)
 *  - Edge‑cases and error handling for internal helpers
 *    (_checkBufferLength, _getValueLength, _fromDer) exercised via
 *    asn1.fromDer().
 *  - Round‑trip conversions (DER ↔︎ values, OID, dates, integers)
 *  - Validation and pretty‑printing utilities
 *
 * Run with:  mocha asn1.test.js
 */

const assert = require('assert');
const asn1 = require('node-forge/lib/asn1');
const forge = require('node-forge');

/**
 * Helper: create a forge.util.ByteBuffer from a hex string.
 */
function hexToBuffer(hex) {
  // ensure even length
  if (hex.length % 2) hex = '0' + hex;
  const bytes = forge.util.hexToBytes(hex);
  return forge.util.createBuffer(bytes);
}

/**
 * Helper: compare two ByteBuffers by their hex representation.
 */
function buffersEqual(buf1, buf2) {
  return buf1.bytes() === buf2.bytes();
}

/* ----------------------------------------------------------------------
 * 1. Exported functions – signatures & basic sanity checks
 * ---------------------------------------------------------------------- */
describe('asn1 public API', function () {
  it('asn1.create – removes undefined values from arrays', function () {
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [1, undefined, 2, undefined, 3]
    );
    assert.deepStrictEqual(obj.value, [1, 2, 3]);
    assert.strictEqual(obj.composed, true);
  });

  it('asn1.copy – deep copies objects, arrays, and strings', function () {
    const original = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01')
      ]
    );
    const copy = asn1.copy(original);
    // modify copy, original stays unchanged
    copy.value[0].value = '\x02';
    assert.notStrictEqual(copy, original);
    assert.notStrictEqual(copy.value[0], original.value[0]);
    assert.strictEqual(original.value[0].value, '\x01');
  });

  it('asn1.equals – true for identical structures, false otherwise', function () {
    const a = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const b = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const c = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x02'
    );
    assert.strictEqual(asn1.equals(a, b), true);
    assert.strictEqual(asn1.equals(a, c), false);
  });

  it('asn1.equals – includes bitStringContents when requested', function () {
    const a = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x00\xFF',
      { bitStringContents: '\x00\xFF' }
    );
    const b = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x00\xFF',
      { bitStringContents: '\x00\xFF' }
    );
    const c = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x00\xFF',
      { bitStringContents: '\x00\x00' }
    );
    assert.strictEqual(
      asn1.equals(a, b, { includeBitStringContents: true }),
      true
    );
    assert.strictEqual(
      asn1.equals(a, c, { includeBitStringContents: true }),
      false
    );
  });

  it('asn1.getBerValueLength – short form, long form and indefinite', function () {
    // short form length = 0x05
    const short = hexToBuffer('05');
    assert.strictEqual(asn1.getBerValueLength(short), 5);

    // long form: 0x81 0xFF => 255
    const long = hexToBuffer('81FF');
    assert.strictEqual(asn1.getBerValueLength(long), 255);

    // indefinite (0x80) => undefined
    const indef = hexToBuffer('80');
    assert.strictEqual(asn1.getBerValueLength(indef), undefined);
  });

  it('asn1.toDer ↔ asn1.fromDer – round‑trip for simple INTEGER', function () {
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01\x00' // value 256
    );
    const der = asn1.toDer(intObj);
    const parsed = asn1.fromDer(der);
    assert.strictEqual(asn1.equals(intObj, parsed), true);
  });

  it('asn1.oidToDer / derToOid – round‑trip and error on huge value', function () {
    const oid = '1.2.840.113549';
    const der = asn1.oidToDer(oid);
    // known DER encoding for the OID (without tag/length)
    assert.strictEqual(der.bytes(), '\x2A\x86\x48\x86\xF7\x0D');

    const back = asn1.derToOid(der);
    assert.strictEqual(back, oid);

    // trigger “value too large” (> 32‑bit)
    assert.throws(() => {
      asn1.oidToDer('1.2.' + (0x1FFFFFFFF).toString());
    }, /OID value too large/);
  });

  it('asn1.utcTimeToDate – Z suffix and offset handling', function () {
    const utcZ = '210101120000Z';
    const dateZ = asn1.utcTimeToDate(utcZ);
    assert.strictEqual(dateZ.toISOString(), '2021-01-01T12:00:00.000Z');

    const utcOffset = '210101120000+0200';
    const dateOffset = asn1.utcTimeToDate(utcOffset);
    // +0200 means local time is 2h later than GMT → subtract 2h
    assert.strictEqual(dateOffset.toISOString(), '2021-01-01T10:00:00.000Z');
  });

  it('asn1.dateToUtcTime ↔ utcTimeToDate – round‑trip', function () {
    const now = new Date(Date.UTC(2022, 5, 15, 8, 30, 45));
    const utcStr = asn1.dateToUtcTime(now);
    const back = asn1.utcTimeToDate(utcStr);
    assert.strictEqual(back.toISOString(), now.toISOString());
  });

  it('asn1.integerToDer / derToInteger – various ranges and overflow', function () {
    const values = [0, 127, -128, 128, -129, 0x7fffffff, -0x80000000];
    values.forEach(v => {
      const der = asn1.integerToDer(v);
      const round = asn1.derToInteger(der);
      assert.strictEqual(round, v);
    });
    // overflow
    assert.throws(() => {
      asn1.integerToDer(0x80000000); // 2^31, out of 32‑bit signed range
    }, /Integer too large/);
  });

  it('asn1.validate – simple schema with optional element', function () {
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01\x01'), // required
        asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BOOLEAN, false, '\xFF')   // optional
      ]
    );
    const schema = {
      name: 'seq',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [
        { name: 'int', tagClass: asn1.Class.UNIVERSAL, type: asn1.Type.INTEGER },
        { name: 'bool', tagClass: asn1.Class.UNIVERSAL, type: asn1.Type.BOOLEAN, optional: true }
      ]
    };
    const errors = [];
    const ok = asn1.validate(obj, schema, null, errors);
    assert.strictEqual(ok, true);
    assert.deepStrictEqual(errors, []);
  });

  it('asn1.prettyPrint – returns a non‑empty string containing tag info', function () {
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01\x02'
    );
    const out = asn1.prettyPrint(intObj);
    assert.ok(out.includes('Tag: Universal'));
    assert.ok(out.includes('INTEGER'));
    assert.ok(out.includes('Value:'));
  });
});

/* ----------------------------------------------------------------------
 * 2. Edge‑cases exercised via asn1.fromDer (internal helpers)
 * ---------------------------------------------------------------------- */
describe('asn1.fromDer – internal edge cases', function () {
  it('_checkBufferLength – throws with proper error properties on truncation', function () {
    // Buffer claims to have a length byte of 0x02 but only 1 value byte follows.
    const der = hexToBuffer('020101'); // INTEGER, length 2, value 0x01 (truncated)
    assert.throws(() => {
      asn1.fromDer(der, { strict: true });
    }, err => {
      // verify custom properties
      return err instanceof Error &&
        err.message.includes('Too few bytes to read ASN.1 value') &&
        typeof err.available === 'number' &&
        typeof err.remaining === 'number' &&
        typeof err.requested === 'number';
    });
  });

  it('_getValueLength – negative length triggers error', function () {
    // Construct a long‑form length that, when interpreted as signed,
    // becomes negative. Use 4 bytes where the most‑significant bit is set.
    // Length bytes: 0x84 0xFF 0xFF 0xFF 0xFF  => -1 (signed 32‑bit)
    const der = forge.util.createBuffer();
    // Tag: INTEGER (0x02)
    der.putByte(0x02);
    // Long‑form length: 0x84 (4 subsequent length bytes)
    der.putByte(0x84);
    der.putByte(0xFF);
    der.putByte(0xFF);
    der.putByte(0xFF);
    der.putByte(0xFF);
    // No value bytes needed – we only care about length parsing.
    assert.throws(() => {
      asn1.fromDer(der, { strict: true });
    }, /Negative length/);
  });

  it('_fromDer – non‑constructed indefinite length throws (strict mode)', function () {
    // Primitive OCTET STRING with indefinite length (illegal)
    const der = forge.util.createBuffer();
    der.putByte(0x04); // OCTETSTRING, primitive
    der.putByte(0x80); // indefinite length marker
    // End‑of‑contents
    der.putByte(0x00);
    der.putByte(0x00);
    assert.throws(() => {
      asn1.fromDer(der, { strict: true });
    }, /Non-constructed ASN.1 object of indefinite length/);
  });

  it('_fromDer – maxDepth enforcement', function () {
    // Build a nested SEQUENCE of depth 5.
    function nestedSeq(depth) {
      if (depth === 0) {
        // innermost: INTEGER 0
        return hexToBuffer('020100');
      }
      const inner = nestedSeq(depth - 1);
      const seq = forge.util.createBuffer();
      seq.putByte(0x30); // SEQUENCE, constructed
      // encode length (short form, should fit)
      const len = inner.length();
      seq.putByte(len);
      seq.putBuffer(inner);
      return seq;
    }
    const der = nestedSeq(5);
    // Default maxDepth = 256 → should parse fine
    const parsed = asn1.fromDer(der);
    assert.ok(parsed);

    // Enforce a low maxDepth (e.g., 3) → expect error
    assert.throws(() => {
      asn1.fromDer(der, { maxDepth: 3 });
    }, /Max depth exceeded/);
  });

  it('fromDer – parse BIT STRING that contains nested ASN.1 (composed value)', function () {
    // Construct BIT STRING containing an INTEGER (value 5)
    const innerInt = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x05'
    );
    const innerDer = asn1.toDer(innerInt);
    // BIT STRING: unused bits = 0, then the DER of the integer
    const bitString = forge.util.createBuffer();
    bitString.putByte(0x03); // BIT STRING tag
    // length = 1 (unused bits) + inner DER length
    const len = 1 + innerDer.length();
    if (len <= 127) {
      bitString.putByte(len);
    } else {
      // long form (won’t happen here)
      bitString.putByte(0x81);
      bitString.putByte(len);
    }
    bitString.putByte(0x00); // unused bits = 0
    bitString.putBuffer(innerDer);
    const parsed = asn1.fromDer(bitString);
    // The parsed object should be a BIT STRING with composed = true
    assert.strictEqual(parsed.type, asn1.Type.BITSTRING);
    assert.strictEqual(parsed.composed, true);
    // Its child should be the INTEGER we embedded
    assert.strictEqual(parsed.value.length, 1);
    assert.strictEqual(parsed.value[0].type, asn1.Type.INTEGER);
    assert.strictEqual(asn1.derToInteger(parsed.value[0].value), 5);
  });
});
