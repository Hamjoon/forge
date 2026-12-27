const assert = require('assert');
const node_forge = require('node-forge');

describe('asn1.fromDer', function () {
  // expose frequently‑used objects
  let asn1;
  let util;

  before(function () {
    // one‑time initialization
    asn1 = node_forge.asn1;
    util = node_forge.util;
  });

  beforeEach(function () {
    // nothing special needed before each test right now
  });

  afterEach(function () {
    // no cleanup required
  });

  after(function () {
    // no global teardown needed
  });

  it('should parse a simple INTEGER', function () {
    // DER: INTEGER 5  => 0x02 0x01 0x05
    const der = util.createBuffer('\x02\x01\x05');
    const obj = asn1.fromDer(der);
    assert.strictEqual(obj.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.constructed, false);
    assert.strictEqual(obj.value, '\x05');
  });

  it('should parse a constructed SEQUENCE containing an INTEGER', function () {
    // DER: SEQUENCE { INTEGER 5 }
    // 0x30 0x03 0x02 0x01 0x05
    const der = util.createBuffer('\x30\x03\x02\x01\x05');
    const seq = asn1.fromDer(der);
    assert.strictEqual(seq.tagClass, asn1.Class.UNIVERSAL);
    assert.strictEqual(seq.type, asn1.Type.SEQUENCE);
    assert.strictEqual(seq.constructed, true);
    assert.ok(Array.isArray(seq.value));
    assert.strictEqual(seq.value.length, 1);
    const int = seq.value[0];
    assert.strictEqual(int.type, asn1.Type.INTEGER);
    assert.strictEqual(int.value, '\x05');
  });

  it('should throw on truncated data when strict mode is true (default)', function () {
    // DER claims length 2 but only 1 byte follows
    const der = util.createBuffer('\x02\x02\x01');
    assert.throws(() => {
      asn1.fromDer(der); // strict = true by default
    }, /Too few bytes to read ASN\.1 value/);
  });

  it('should parse truncated data when strict mode is false', function () {
    // Same truncated buffer, but with strict:false
    const der = util.createBuffer('\x02\x02\x01');
    const obj = asn1.fromDer(der, { strict: false });
    // Length is reduced to the remaining byte(s)
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value, '\x01');
  });

  it('should error when extra bytes remain and parseAllBytes is true (default)', function () {
    // Valid INTEGER followed by an extra byte
    const der = util.createBuffer('\x02\x01\x05\xFF');
    assert.throws(() => {
      asn1.fromDer(der);
    }, /Unparsed DER bytes remain after ASN\.1 parsing/);
  });

  it('should succeed when extra bytes remain but parseAllBytes is false', function () {
    const der = util.createBuffer('\x02\x01\x05\xFF');
    const obj = asn1.fromDer(der, { parseAllBytes: false });
    assert.strictEqual(obj.type, asn1.Type.INTEGER);
    assert.strictEqual(obj.value, '\x05');
    // The buffer should now have one byte left (0xFF)
    assert.strictEqual(der.length(), 1);
    assert.strictEqual(der.getByte(), 0xFF);
  });
});
