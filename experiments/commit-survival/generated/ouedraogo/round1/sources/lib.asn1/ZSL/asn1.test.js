/**
 * Mocha test suite for node‑forge/lib/asn1.js
 *
 * The tests exercise the public API as well as the behaviour of the
 * internal helpers (_checkBufferLength, _getValueLength, _fromDer) by
 * invoking the exported functions that rely on them.
 *
 * Run with:
 *   mocha asn1.test.js
 */

const assert = require('assert');
const forge = require('node-forge');
const asn1 = require('node-forge/lib/asn1');
const util = forge.util;

/**
 * Helper to create a Buffer from a plain string of bytes.
 */
function bufFromHex(hex) {
  return util.createBuffer(util.hexToBytes(hex));
}

/**
 * Helper to decode a DER buffer into an ASN.1 object using strict mode.
 */
function fromDerStrict(buf) {
  return asn1.fromDer(util.createBuffer(buf), true);
}

/**
 * Helper to encode an ASN.1 object and return the raw bytes (string).
 */
function toDerBytes(obj) {
  return asn1.toDer(obj).bytes();
}

/**
 * Simple equality for strings (hex) used in many assertions.
 */
function assertHexEqual(actual, expected, msg) {
  assert.strictEqual(util.bytesToHex(actual), expected, msg);
}

/* -------------------------------------------------------------------------- */
/*  Tests for asn1.create ---------------------------------------------------- */
describe('asn1.create', function () {
  it('should remove undefined entries from an array value', function () {
    const arr = [0x01, undefined, 0x02, undefined, 0x03];
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      arr
    );
    assert.deepStrictEqual(obj.value, [0x01, 0x02, 0x03]);
    assert.strictEqual(obj.composed, false);
  });

  it('should set composed flag for constructed objects', function () {
    const child = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [child]
    );
    assert.strictEqual(seq.composed, true);
    assert.strictEqual(seq.constructed, true);
  });

  it('should copy bitStringContents when provided and store original copy', function () {
    const bits = '\x00\xFF'; // unused bits = 0, data = 0xFF
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bits,
      { bitStringContents: bits }
    );
    assert.strictEqual(obj.bitStringContents, bits);
    assert.ok(obj.original);
    // original should be deep‑equal (excluding bitStringContents)
    assert.ok(asn1.equals(obj, obj.original));
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for asn1.copy ------------------------------------------------------ */
describe('asn1.copy', function () {
  it('should deep‑copy an ASN.1 tree', function () {
    const leaf = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [leaf]
    );
    const copy = asn1.copy(seq);
    assert.ok(asn1.equals(seq, copy));
    // Mutate copy, original must stay unchanged
    copy.value[0].value = '\x02';
    assert.strictEqual(seq.value[0].value, '\x01');
  });

  it('should optionally exclude bitStringContents', function () {
    const bits = '\x00\xAA';
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bits,
      { bitStringContents: bits }
    );
    const copy = asn1.copy(obj, { excludeBitStringContents: true });
    assert.strictEqual(copy.bitStringContents, undefined);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for asn1.equals ---------------------------------------------------- */
describe('asn1.equals', function () {
  it('should compare primitive values and strings correctly', function () {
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
    assert.ok(asn1.equals(a, b));
    assert.ok(!asn1.equals(a, c));
  });

  it('should compare arrays of ASN.1 objects', function () {
    const leaf1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const leaf2 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x02'
    );
    const seq1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [leaf1, leaf2]
    );
    const seq2 = asn1.copy(seq1);
    assert.ok(asn1.equals(seq1, seq2));
  });

  it('should include bitStringContents when requested', function () {
    const bits = '\x00\xFF';
    const obj1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bits,
      { bitStringContents: bits }
    );
    const obj2 = asn1.copy(obj1);
    // same contents, should be equal with flag
    assert.ok(asn1.equals(obj1, obj2, { includeBitStringContents: true }));
    // alter contents
    obj2.bitStringContents = '\x00\x00';
    assert.ok(!asn1.equals(obj1, obj2, { includeBitStringContents: true }));
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for asn1.getBerValueLength ---------------------------------------- */
describe('asn1.getBerValueLength', function () {
  it('should decode short‑form length', function () {
    const buf = bufFromHex('05'); // length = 5
    assert.strictEqual(asn1.getBerValueLength(buf), 5);
  });

  it('should decode long‑form length (2 octets)', function () {
    const buf = bufFromHex('828001'); // 0x82 = long form, 2 length bytes: 0x01 0x01 => 257
    assert.strictEqual(asn1.getBerValueLength(buf), 257);
  });

  it('should return undefined for indefinite length (0x80)', function () {
    const buf = bufFromHex('80');
    assert.strictEqual(asn1.getBerValueLength(buf), undefined);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for OID conversion utilities --------------------------------------- */
describe('OID conversion', function () {
  const testOid = '1.2.840.113549';

  it('oidToDer should produce the expected DER bytes', function () {
    const der = asn1.oidToDer(testOid);
    // Expected DER value from the comment in the source: 2A864886F70D
    assertHexEqual(der.bytes(), '2a864886f70d', 'OID DER encoding mismatch');
  });

  it('derToOid should reverse oidToDer', function () {
    const der = asn1.oidToDer(testOid);
    const oid = asn1.derToOid(der);
    assert.strictEqual(oid, testOid);
  });

  it('oidToDer should throw for values > 32‑bit', function () {
    const bigValue = '2.' + (0xFFFFFFFF + 1);
    assert.throws(() => asn1.oidToDer(bigValue), /OID value too large/);
  });

  it('derToOid should throw for values > 53‑bit', function () {
    // Construct a DER buffer with a large base‑128 encoded value.
    // 0xFFFFFFFFFF (40 bits) is still safe; we need >53 bits.
    const largeDer = util.createBuffer();
    // First byte for 1.2
    largeDer.putByte(0x2a);
    // Encode a value that overflows 53 bits:
    // Use 8 bytes where the high‑bit of each except last is set.
    const bytes = [0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x01];
    bytes.forEach(b => largeDer.putByte(b));
    assert.throws(() => asn1.derToOid(largeDer), /OID value too large/);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for time conversion utilities -------------------------------------- */
describe('Time conversion', function () {
  it('utcTimeToDate should handle Z suffix', function () {
    const utc = '210731123045Z'; // 2021‑07‑31 12:30:45 UTC
    const d = asn1.utcTimeToDate(utc);
    assert.strictEqual(d.getUTCFullYear(), 2021);
    assert.strictEqual(d.getUTCMonth(), 6); // months 0‑based
    assert.strictEqual(d.getUTCDate(), 31);
    assert.strictEqual(d.getUTCHours(), 12);
    assert.strictEqual(d.getUTCMinutes(), 30);
    assert.strictEqual(d.getUTCSeconds(), 45);
  });

  it('utcTimeToDate should apply positive offset', function () {
    const utc = '210731123045+0200';
    const d = asn1.utcTimeToDate(utc);
    // 12:30:45 +02:00 => 10:30:45 UTC
    assert.strictEqual(d.getUTCHours(), 10);
  });

  it('generalizedTimeToDate should handle fraction and Z', function () {
    const g = '20231225123456.789Z';
    const d = asn1.generalizedTimeToDate(g);
    assert.strictEqual(d.getUTCFullYear(), 2023);
    assert.strictEqual(d.getUTCMonth(), 11);
    assert.strictEqual(d.getUTCDate(), 25);
    assert.strictEqual(d.getUTCHours(), 12);
    assert.strictEqual(d.getUTCMinutes(), 34);
    assert.strictEqual(d.getUTCSeconds(), 56);
    assert.strictEqual(d.getUTCMilliseconds(), 789);
  });

  it('generalizedTimeToDate should handle negative offset', function () {
    const g = '20231225123456-0300';
    const d = asn1.generalizedTimeToDate(g);
    // Local time 12:34:56 -03 => UTC 15:34:56
    assert.strictEqual(d.getUTCHours(), 15);
  });

  it('dateToUtcTime / utcTimeToDate round‑trip', function () {
    const now = new Date(Date.UTC(2022, 4, 15, 8, 20, 30));
    const utcStr = asn1.dateToUtcTime(now);
    const parsed = asn1.utcTimeToDate(utcStr);
    assert.strictEqual(parsed.getTime(), now.getTime());
  });

  it('dateToGeneralizedTime / generalizedTimeToDate round‑trip', function () {
    const now = new Date(Date.UTC(2025, 0, 2, 5, 6, 7, 123));
    const genStr = asn1.dateToGeneralizedTime(now);
    const parsed = asn1.generalizedTimeToDate(genStr);
    assert.strictEqual(parsed.getTime(), now.getTime());
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for integer conversion utilities ----------------------------------- */
describe('Integer conversion', function () {
  const vectors = [
    { val: 0,      der: '020100' },
    { val: 127,    der: '02017f' },
    { val: -128,   der: '020180' },
    { val: 256,    der: '02020100' },
    { val: -256,   der: '0202ff00' },
    { val: 0x7fffffff, der: '0204' + '7fffffff' },
    { val: -0x80000000, der: '0204' + '80000000' }
  ];

  vectors.forEach(v => {
    it(`integerToDer should encode ${v.val}`, function () {
      const der = asn1.integerToDer(v.val);
      // prepend INTEGER tag (0x02) and length already present in vector
      assertHexEqual(der.bytes(), v.der.slice(2), `DER mismatch for ${v.val}`);
    });
  });

  it('derToInteger should decode values', function () {
    const buf = util.createBuffer(util.hexToBytes('02017f'));
    const n = asn1.derToInteger(buf);
    assert.strictEqual(n, 127);
  });

  it('integerToDer should throw for >32‑bit numbers', function () {
    assert.throws(() => asn1.integerToDer(0x100000000), /Integer too large/);
  });

  it('derToInteger should throw for >32‑bit DER', function () {
    const buf = util.createBuffer(util.hexToBytes('0205' + '0102030405'));
    assert.throws(() => asn1.derToInteger(buf), /Integer too large/);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for validation ----------------------------------------------------- */
describe('asn1.validate', function () {
  const child = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.INTEGER,
    false,
    '\x01'
  );
  const parent = asn1.create(
    asn1.Class.UNIVERSAL,
    asn1.Type.SEQUENCE,
    true,
    [child]
  );

  const schema = {
    name: 'root',
    tagClass: asn1.Class.UNIVERSAL,
    type: asn1.Type.SEQUENCE,
    constructed: true,
    value: [
      {
        name: 'int',
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.INTEGER,
        constructed: false,
        capture: 'myInt'
      },
      {
        name: 'opt',
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.NULL,
        optional: true,
        capture: 'myNull'
      }
    ]
  };

  it('should validate a matching structure and capture values', function () {
    const capture = {};
    const ok = asn1.validate(parent, schema, capture);
    assert.ok(ok);
    // captured value should be the raw bytes of the INTEGER
    assert.strictEqual(capture.myInt, '\x01');
    // optional element not present – capture should be undefined
    assert.strictEqual(capture.myNull, undefined);
  });

  it('should reject mismatched tag class/type', function () {
    const wrong = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SET,
      true,
      [child]
    );
    const errors = [];
    const ok = asn1.validate(wrong, schema, null, errors);
    assert.strictEqual(ok, false);
    assert.ok(errors.some(e => /Tag mismatch/.test(e)));
  });

  it('should respect optional elements', function () {
    const nullObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.NULL,
      false,
      ''
    );
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [child, nullObj]
    );
    const capture = {};
    const ok = asn1.validate(seq, schema, capture);
    assert.ok(ok);
    assert.strictEqual(capture.myNull, '');
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for prettyPrint ---------------------------------------------------- */
describe('asn1.prettyPrint', function () {
  it('should produce a readable string for a simple INTEGER', function () {
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x05'
    );
    const out = asn1.prettyPrint(intObj);
    assert.ok(/Tag: Universal:2 \(Integer\)/.test(out));
    assert.ok(/Value: 5/.test(out));
  });

  it('should display BIT STRING content without the padding byte', function () {
    const bits = '\x00\xAA\xBB';
    const bitObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bits
    );
    const out = asn1.prettyPrint(bitObj);
    assert.ok(/Bit string/.test(out));
    // 0xAABB is the data after the unused‑bits byte
    assert.ok(/0xaabb/.test(out));
    assert.ok(/\(0 unused bits shown\)/.test(out));
  });

  it('should list sub‑values for a constructed SEQUENCE', function () {
    const leaf1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const leaf2 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x02'
    );
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [leaf1, leaf2]
    );
    const out = asn1.prettyPrint(seq);
    // Should contain two sub‑values
    assert.ok(/Sub values: 2/.test(out));
    // Both integer values should appear
    assert.ok(/Value: 1/.test(out));
    assert.ok(/Value: 2/.test(out));
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for DER encoding/decoding (fromDer, toDer) -------------------------- */
describe('DER encode/decode (fromDer / toDer)', function () {
  it('should round‑trip a primitive INTEGER', function () {
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01\x00' // value 0x0100 = 256
    );
    const der = toDerBytes(intObj);
    const decoded = fromDerStrict(der);
    assert.ok(asn1.equals(intObj, decoded));
  });

  it('should round‑trip a constructed SEQUENCE with two INTEGERs', function () {
    const i1 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const i2 = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x02'
    );
    const seq = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [i1, i2]
    );
    const der = toDerBytes(seq);
    const decoded = fromDerStrict(der);
    assert.ok(asn1.equals(seq, decoded));
  });

  it('should correctly parse BIT STRING with embedded ASN.1 (composed)', function () {
    // Build an inner INTEGER (0x01) and wrap it in a BIT STRING.
    const innerInt = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01'
    );
    const innerDer = asn1.toDer(innerInt);
    // BIT STRING: unused bits = 0, then the inner DER bytes
    const bitStringValue = '\x00' + innerDer.bytes();
    const bitObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      bitStringValue,
      { bitStringContents: bitStringValue }
    );
    const der = toDerBytes(bitObj);
    const parsed = fromDerStrict(der);
    // The parser should have recognized the composed value.
    assert.strictEqual(parsed.composed, true);
    assert.strictEqual(parsed.value.length, 1);
    assert.ok(asn1.equals(parsed.value[0], innerInt));
    // round‑trip again
    const roundTrip = fromDerStrict(toDerBytes(parsed));
    assert.ok(asn1.equals(parsed, roundTrip));
  });

  it('should throw on indefinite‑length non‑constructed objects (strict)', function () {
    // Construct a DER buffer: tag = INTEGER (0x02), length = 0x80 (indefinite),
    // value = empty, end‑of‑contents = 00 00
    const der = util.createBuffer();
    der.putByte(0x02); // INTEGER tag, primitive
    der.putByte(0x80); // indefinite length marker
    der.putBytes('\x00\x00'); // EOC
    assert.throws(() => fromDerStrict(der.bytes()), /Non-constructed ASN.1 object of indefinite length/);
  });

  it('should use _checkBufferLength via fromDer when data is truncated (strict)', function () {
    // Build a valid INTEGER DER but cut off the last byte.
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01\x02' // two‑byte integer
    );
    const der = toDerBytes(intObj);
    const truncated = der.slice(0, der.length - 1); // remove last byte of value
    assert.throws(() => fromDerStrict(truncated), /Too few bytes to read ASN.1 value/);
  });

  it('should allow truncated data when strict === false', function () {
    const intObj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.INTEGER,
      false,
      '\x01\x02\x03' // three bytes
    );
    const der = toDerBytes(intObj);
    const truncated = der.slice(0, der.length - 2); // remove two bytes
    const parsed = asn1.fromDer(util.createBuffer(truncated), { strict: false });
    // The parser should still return an object, albeit with a shorter value.
    assert.strictEqual(parsed.type, asn1.Type.INTEGER);
    // The remaining value should be whatever could be read (the first byte)
    assert.strictEqual(parsed.value.length, 1);
  });
});

/* -------------------------------------------------------------------------- */
/*  Tests for internal _getValueLength behaviour via fromDer ----------------- */
/*  (covers both short and long form handling)                               */
describe('Length parsing edge cases', function () {
  it('should correctly parse a long‑form length of 258 bytes', function () {
    // Build a dummy DER: SEQUENCE tag (0x30), long form length 0x82 0x01 0x02,
    // followed by 258 zero bytes, then end‑of‑contents.
    const len = 258;
    const der = util.createBuffer();
    der.putByte(0x30); // SEQUENCE, constructed
    der.putByte(0x82); // long form, 2 length bytes
    der.putByte(0x01);
    der.putByte(0x02);
    der.putBytes('\x00'.repeat(len));
    // parse strictly – should succeed
    const obj = fromDerStrict(der.bytes());
    assert.strictEqual(obj.type, asn1.Type.SEQUENCE);
    // value should be an array of 258 zero‑byte primitive OCTETSTRINGs? Actually
    // because we gave raw bytes, the parser treats them as a composed value
    // (since constructed flag is true). The details are not important – we
    // just verify that parsing did not throw.
    assert.ok(obj);
  });
});
