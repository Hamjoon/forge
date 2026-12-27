/**
 * Mocha test suite for the `node-forge/lib/asn1` module.
 *
 * The tests cover:
 *   • Exported functions and their signatures
 *   • Basic functionality of each exported API
 *   • Edge‑cases and error handling (including internal helpers accessed
 *     indirectly via the public API)
 *
 * The module is imported with:
 *   const asn1 = require('node-forge/lib/asn1');
 *   const forge = require('node-forge');
 *
 * Node’s built‑in `assert` is used for assertions.
 */

const assert = require('assert');
const asn1 = require('node-forge/lib/asn1');
const forge = require('node-forge');

describe('asn1 module – exported API', () => {
  /* ----------------------------------------------------------------------
   * 1. asn1.create
   * ---------------------------------------------------------------------- */
  it('asn1.create – creates an object and removes undefined entries', () => {
    const obj = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.SEQUENCE,
      true,
      [0x01, undefined, 0x02],
      { bitStringContents: '\x00\xFF' }
    );

    // undefined entries should be removed
    assert.deepStrictEqual(obj.value, [0x01, 0x02]);

    // bitStringContents handling
    assert.strictEqual(obj.bitStringContents, '\x00\xFF');
    assert.ok(obj.original); // original copy should exist
  });

  /* ----------------------------------------------------------------------
   * 2. asn1.copy
   * ---------------------------------------------------------------------- */
  it('asn1.copy – deep copies objects and respects options', () => {
    const original = asn1.create(
      asn1.Class.UNIVERSAL,
      asn1.Type.BITSTRING,
      false,
      '\x00\xFF',
      { bitStringContents: '\x00\xFF' }
    );
    const clone = asn1.copy(original);
    // modify clone, original must stay unchanged
    clone.value = '\x00\x00';
    assert.notStrictEqual(clone.value, original.value);
    // bitStringContents should be copied by default
    assert.strictEqual(clone.bitStringContents, original.bitStringContents);

    const cloneNoBSC = asn1.copy(original, { excludeBitStringContents: true });
    assert.strictEqual(cloneNoBSC.bitStringContents, undefined);
  });

  /* ----------------------------------------------------------------------
   * 3. asn1.equals
   * ---------------------------------------------------------------------- */
  it('asn1.equals – compares primitives, arrays and bitStringContents', () => {
    const a = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01');
    const b = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, '\x01');
    assert.ok(asn1.equals(a, b));

    // different bitStringContents
    const c = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, '\x00\xFF', {
      bitStringContents: '\x00\xFF'
    });
    const d = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.BITSTRING, false, '\x00\xFF', {
      bitStringContents: '\x00\x00'
    });
    assert.ok(!asn1.equals(c, d));
    assert.ok(asn1.equals(c, d, { includeBitStringContents: false }));
  });

  /* ----------------------------------------------------------------------
   * 4. asn1.getBerValueLength
   * ---------------------------------------------------------------------- */
  it('asn1.getBerValueLength – short, long and indefinite forms', () => {
    // short form length = 5
    const bufShort = forge.util.createBuffer('\x05');
    assert.strictEqual(asn1.getBerValueLength(bufShort), 5);

    // long form length = 0x0123 (291)
    const bufLong = forge.util.createBuffer('\x82\x01\x23');
    assert.strictEqual(asn1.getBerValueLength(bufLong), 0x0123);

    // indefinite form (0x80) → undefined
    const bufIndef = forge.util.createBuffer('\x80');
    assert.strictEqual(asn1.getBerValueLength(bufIndef), undefined);
  });

  /* ----------------------------------------------------------------------
   * 5. asn1.fromDer / asn1.toDer (basic round‑trip)
   * ---------------------------------------------------------------------- */
  it('asn1.fromDer – parses a simple INTEGER', () => {
    // DER: INTEGER 5  => 0x02 0x01 0x05
    const der = forge.util.createBuffer('\x02\x01\x05');
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.constructed, false);
    assert.strictEqual(obj.value, '\x05');
  });

  it('asn1.fromDer – parses a constructed SEQUENCE containing an INTEGER', () => {
    // DER: SEQUENCE { INTEGER 5 }  => 0x30 0x03 0x02 0x01 0x05
    const der = forge.util.createBuffer('\x30\x03\x02\x01\x05');
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.SEQUENCE);
    assert.strictEqual(obj.constructed, true);
    assert.ok(Array.isArray(obj.value));
    assert.strictEqual(obj.value.length, 1);
    assert.strictEqual(obj.value[0].type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value[0].value, '\x05');
  });

  it('asn1.toDer – round‑trip matches original DER', () => {
    const original = forge.util.createBuffer('\x30\x03\x02\x01\x05');
    const parsed = asn1.fromDer(original);
    const rebuilt = asn1.toDer(parsed);
    assert.strictEqual(rebuilt.bytes(), original.bytes());
  });

  /* ----------------------------------------------------------------------
   * 6. Edge cases – internal helpers via public API
   * ---------------------------------------------------------------------- */
  it('asn1.fromDer – throws when buffer ends prematurely (strict mode)', () => {
    // Truncated INTEGER (missing value byte)
    const der = forge.util.createBuffer('\x02\x01');
    assert.throws(() => {
      asn1.fromDer(der);
    }, err => {
      assert.ok(err instanceof Error);
      assert.strictEqual(err.message, 'Too few bytes to read ASN.1 value.');
      assert.strictEqual(err.available, 2);
      assert.strictEqual(err.remaining, 0);
      assert.strictEqual(err.requested, 1);
      return true;
    });
  });

  it('asn1.fromDer – non‑strict mode tolerates truncated values', () => {
    const der = forge.util.createBuffer('\x02\x01'); // same truncated buffer
    const obj = asn1.fromDer(der, { strict: false });
    // In non‑strict mode the parser uses the remaining bytes as the value
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value, ''); // no value bytes left
  });

  it('asn1.fromDer – indefinite length on non‑constructed object throws', () => {
    // INTEGER with indefinite length (0x80) – illegal
    const der = forge.util.createBuffer('\x02\x80\x00\x00');
    assert.throws(() => {
      asn1.fromDer(der);
    }, err => err.message.includes('Non-constructed ASN.1 object of indefinite length'));
  });

  it('asn1.fromDer – extra bytes after parsing cause error when parseAllBytes=true', () => {
    // Valid INTEGER followed by stray byte 0xFF
    const der = forge.util.createBuffer('\x02\x01\x05\xFF');
    assert.throws(() => {
      asn1.fromDer(der); // parseAllBytes defaults to true
    }, err => err.message.includes('Unparsed DER bytes remain after ASN.1 parsing'));
  });

  it('asn1.fromDer – long‑form length parsing works', () => {
    // OCTET STRING with length 130 (0x82) filled with 'A's
    const length = 130;
    const lenBuf = String.fromCharCode(0x82, 0x00, 0x82);
    const payload = 'A'.repeat(length);
    const der = forge.util.createBuffer('\x04' + lenBuf + payload);
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.type, asn1.Type.OCTETSTRING);
    assert.strictEqual(obj.value.length, length);
    assert.strictEqual(obj.value, payload);
  });

  /* ----------------------------------------------------------------------
   * 7. OID conversion helpers
   * ---------------------------------------------------------------------- */
  it('asn1.oidToDer / asn1.derToOid – round‑trip for known OID', () => {
    const oid = '1.2.840.113549';
    const der = asn1.oidToDer(oid);
    // Expected DER bytes (without tag/length) = 0x2A864886F70D
    assert.strictEqual(forge.util.bytesToHex(der.bytes()), '2a864886f70d');
    const back = asn1.derToOid(der);
    assert.strictEqual(back, oid);
  });

  it('asn1.oidToDer – throws when a component exceeds 32‑bit limit', () => {
    const tooBig = '1.2.' + (0x1FFFFFFFF).toString(); // > 32‑bit
    assert.throws(() => {
      asn1.oidToDer(tooBig);
    }, err => err.message.includes('OID value too large'));
  });

  it('asn1.derToOid – throws when a component would exceed 53‑bit safe integer', () => {
    // Create a DER buffer that would overflow the safe‑integer check.
    // Use a value of 0x400000000000 (just above 0x3fffffffffff).
    const buf = forge.util.createBuffer();
    // First byte for 1.2 (same as before)
    buf.putByte(0x2A);
    // Encode a large value using base‑128 with continuation bits.
    // 0x400000000000 = binary 100 0000 ... (needs 7 bytes)
    const largeBytes = [0x81, 0x80, 0x80, 0x80, 0x80, 0x80, 0x00];
    largeBytes.forEach(b => buf.putByte(b));
    assert.throws(() => {
      asn1.derToOid(buf);
    }, err => err.message.includes('OID value too large'));
  });

  /* ----------------------------------------------------------------------
   * 8. UTC / Generalized time conversion
   * ---------------------------------------------------------------------- */
  it('asn1.utcTimeToDate / asn1.dateToUtcTime – round‑trip (pre‑2050)', () => {
    const date = new Date(Date.UTC(2023, 4, 17, 12, 34, 56)); // 2023‑05‑17
    const utc = asn1.dateToUtcTime(date);
    const parsed = asn1.utcTimeToDate(utc);
    assert.strictEqual(parsed.getTime(), date.getTime());
  });

  it('asn1.utcTimeToDate – handles year 2050+ correctly (uses 19xx)', () => {
    // 2050 → YY = 50 → interpreted as 1950
    const utc = '500101000000Z'; // 1950‑01‑01
    const parsed = asn1.utcTimeToDate(utc);
    assert.strictEqual(parsed.getUTCFullYear(), 1950);
  });

  it('asn1.utcTimeToDate – parses offset +hh\'mm\'', () => {
    const utc = '2301011200+0200'; // 2023‑01‑01 12:00 GMT+2 → 10:00 UTC
    const parsed = asn1.utcTimeToDate(utc);
    assert.strictEqual(parsed.getUTCHours(), 10);
  });

  it('asn1.generalizedTimeToDate / asn1.dateToGeneralizedTime – round‑trip', () => {
    const date = new Date(Date.UTC(2049, 11, 31, 23, 59, 59));
    const gt = asn1.dateToGeneralizedTime(date);
    const parsed = asn1.generalizedTimeToDate(gt);
    assert.strictEqual(parsed.getTime(), date.getTime());
  });

  /* ----------------------------------------------------------------------
   * 9. INTEGER DER helpers
   * ---------------------------------------------------------------------- */
  it('asn1.integerToDer – encodes small positive and negative values', () => {
    const pos = asn1.integerToDer(127);
    assert.strictEqual(forge.util.bytesToHex(pos.bytes()), '7f'); // 0x7F

    const neg = asn1.integerToDer(-128);
    assert.strictEqual(forge.util.bytesToHex(neg.bytes()), '80'); // 0x80
  });

  it('asn1.integerToDer – throws for values outside 32‑bit range', () => {
    assert.throws(() => {
      asn1.integerToDer(0x80000000); // 2^31, out of signed 32‑bit
    }, err => err.message.includes('Integer too large'));
  });

  it('asn1.derToInteger – decodes back to original number', () => {
    const buf = asn1.integerToDer(-12345);
    const n = asn1.derToInteger(buf);
    assert.strictEqual(n, -12345);
  });

  it('asn1.derToInteger – throws for buffers >4 bytes', () => {
    const longBuf = forge.util.createBuffer('\x01\x02\x03\x04\x05');
    assert.throws(() => {
      asn1.derToInteger(longBuf);
    }, err => err.message.includes('Integer too large'));
  });

  /* ----------------------------------------------------------------------
   * 10. asn1.validate
   * ---------------------------------------------------------------------- */
  it('asn1.validate – basic schema validation succeeds', () => {
    // Build a simple SEQUENCE { INTEGER }
    const der = forge.util.createBuffer('\x30\x03\x02\x01\x0A'); // INTEGER 10
    const obj = asn1.fromDer(der);
    const schema = {
      name: 'root',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [{
        name: 'int',
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.INTEGER,
        constructed: false
      }]
    };
    const capture = {};
    const ok = asn1.validate(obj, schema, capture);
    assert.ok(ok);
    assert.deepStrictEqual(capture, {}); // no captures defined
  });

  it('asn1.validate – optional elements are ignored when absent', () => {
    const der = forge.util.createBuffer('\x30\x00'); // empty SEQUENCE
    const obj = asn1.fromDer(der);
    const schema = {
      name: 'root',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.SEQUENCE,
      constructed: true,
      value: [{
        name: 'opt',
        optional: true,
        tagClass: asn1.Class.UNIVERSAL,
        type: asn1.Type.INTEGER,
        constructed: false
      }]
    };
    const ok = asn1.validate(obj, schema);
    assert.ok(ok);
  });

  it('asn1.validate – capture works for values and bit‑string contents', () => {
    // BIT STRING with zero unused bits and payload 0xFF
    const der = forge.util.createBuffer('\x03\x02\x00\xFF');
    const obj = asn1.fromDer(der);
    const schema = {
      name: 'root',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.BITSTRING,
      constructed: false,
      captureBitStringContents: 'bsc',
      captureBitStringValue: 'bsv'
    };
    const capture = {};
    const ok = asn1.validate(obj, schema, capture);
    assert.ok(ok);
    assert.strictEqual(capture.bsc, '\x00\xFF');
    assert.strictEqual(capture.bsv, '\xFF');
  });

  it('asn1.validate – throws when captureBitStringValue encounters non‑zero unused bits', () => {
    // BIT STRING with 1 unused bit (illegal for captureBitStringValue)
    const der = forge.util.createBuffer('\x03\x02\x01\xFF');
    const obj = asn1.fromDer(der);
    const schema = {
      name: 'root',
      tagClass: asn1.Class.UNIVERSAL,
      type: asn1.Type.BITSTRING,
      constructed: false,
      captureBitStringValue: 'bsv'
    };
    const capture = {};
    assert.throws(() => {
      asn1.validate(obj, schema, capture);
    }, err => err.message.includes('captureBitStringValue only supported for zero unused bits'));
  });

  /* ----------------------------------------------------------------------
   * 11. asn1.prettyPrint
   * ---------------------------------------------------------------------- */
  it('asn1.prettyPrint – produces a human readable description', () => {
    const der = forge.util.createBuffer('\x02\x01\x0A'); // INTEGER 10
    const obj = asn1.fromDer(der);
    const txt = asn1.prettyPrint(obj);
    // Should contain tag info and the decoded integer value
    assert.ok(txt.includes('Tag: Universal:2 (Integer)'));
    assert.ok(txt.includes('Value: 10'));
  });
});
