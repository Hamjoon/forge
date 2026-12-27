const assert = require('assert');
const util = require('node-forge/lib/util');

describe('ByteStringBuffer', function () {
  /** The buffer instance used in most tests */
  let buf;

  /** Runs once before the whole suite */
  before(function () {
    // No global setup needed
  });

  /** Runs before each test case */
  beforeEach(function () {
    // start each test with a fresh empty buffer
    buf = new util.ByteStringBuffer();
  });

  /** Runs after each test case */
  afterEach(function () {
    // clear reference – helps GC in long runs
    buf = null;
  });

  /** Runs once after the whole suite */
  after(function () {
    // No global teardown needed
  });

  it('should construct from a binary string', function () {
    const data = '\x01\x02\x03';
    const b = new util.ByteStringBuffer(data);
    assert.strictEqual(b.getBytes(3), data);
    assert.strictEqual(b.isEmpty(), true);
  });

  it('should correctly report length and emptiness', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
    buf.putByte(0xAA);
    assert.strictEqual(buf.length(), 1);
    assert.strictEqual(buf.isEmpty(), false);
  });

  it('should put and get single bytes', function () {
    buf.putByte(0x41); // 'A'
    assert.strictEqual(buf.getByte(), 0x41);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should put and get multiple bytes', function () {
    const bytes = '\x10\x20\x30\x40';
    buf.putBytes(bytes);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(2), '\x10\x20');
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getBytes(), '\x30\x40'); // read remaining
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly handle big‑endian 16‑bit integers', function () {
    buf.putInt16(0xABCD);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16(), 0xABCD);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly handle little‑endian 16‑bit integers', function () {
    buf.putInt16Le(0x1234);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getInt16Le(), 0x1234);
  });

  it('should correctly handle big‑endian 32‑bit integers', function () {
    buf.putInt32(0x11223344);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getInt32(), 0x11223344);
  });

  it('should correctly handle little‑endian 32‑bit integers', function () {
    buf.putInt32Le(0xA1B2C3D4);
    assert.strictEqual(buf.length(), 4);
    // getInt32Le returns a signed 32‑bit value; convert to unsigned for comparison
    assert.strictEqual(buf.getInt32Le() >>> 0, 0xA1B2C3D4);
  });

  it('should convert to hex correctly', function () {
    buf.putBytes('\x00\x0F\x10\xFF');
    assert.strictEqual(buf.toHex(), '000f10ff');
  });

  it('should encode/decode UTF‑8 strings', function () {
    const str = 'föø ßår';
    buf.putString(str);
    // toString internally decodes UTF‑8
    assert.strictEqual(buf.toString(), str);
  });

  it('should fill with a byte correctly', function () {
    buf.fillWithByte(0x7E, 5);
    assert.strictEqual(buf.getBytes(5), '\x7E\x7E\x7E\x7E\x7E');
  });

  it('should create an independent copy', function () {
    buf.putBytes('\x01\x02\x03');
    const copy = buf.copy();
    // modify original
    buf.putByte(0xFF);
    // copy should stay unchanged
    assert.strictEqual(copy.getBytes(), '\x01\x02\x03');
    // original now has extra byte
    assert.strictEqual(buf.getBytes(), '\x01\x02\x03\xFF');
  });

  it('should compact after reading', function () {
    buf.putBytes('ABCD');
    buf.getBytes(2); // read 'AB'
    assert.strictEqual(buf.length(), 2);
    buf.compact();
    assert.strictEqual(buf.bytes(), 'CD');
    assert.strictEqual(buf.read, 0);
  });

  it('should truncate correctly', function () {
    buf.putBytes('1234567890');
    buf.truncate(4); // remove last 4 bytes
    assert.strictEqual(buf.getBytes(), '123456');
  });

  it('should support signed integer put/get', function () {
    // signed 8‑bit (-5)
    buf.putSignedInt(-5, 8);
    assert.strictEqual(buf.getSignedInt(8), -5);
    // signed 16‑bit (-300)
    buf.putSignedInt(-300, 16);
    assert.strictEqual(buf.getSignedInt(16), -300);
  });

  it('should support generic n‑bit integer put/get (big‑endian)', function () {
    buf.putInt(0xDEADBEEF, 32);
    // getInt returns signed 32‑bit; convert to unsigned for comparison
    assert.strictEqual(buf.getInt(32) >>> 0, 0xDEADBEEF);
  });

  it('should correctly report the last byte', function () {
    buf.putBytes('\x01\x02\x03');
    assert.strictEqual(buf.last(), 0x03);
  });

  it('should allow setting a byte at an arbitrary index', function () {
    buf.putBytes('\x00\x00\x00');
    buf.setAt(1, 0xFF);
    assert.strictEqual(buf.at(1), 0xFF);
    assert.strictEqual(buf.bytes(), '\x00\xFF\x00');
  });

  it('stores a plain string verbatim', function () {
    const b = new util.ByteStringBuffer('ABC');
    assert.strictEqual(b.bytes(), 'ABC');
  });

  it('converts an ArrayBuffer to the same bytes', function () {
    const arr = new Uint8Array([0x41, 0x42, 0x43]);
    const b = new util.ByteStringBuffer(arr.buffer);
    assert.strictEqual(b.bytes(), 'ABC');
  });

  it('converts an ArrayBufferView (Uint8Array) correctly', function () {
    const view = new Uint8Array([0x01, 0x02, 0x03]);
    const b = new util.ByteStringBuffer(view);
    assert.strictEqual(b.bytes(), '\x01\x02\x03');
  });

  it('detects a Node Buffer and uses toString("binary")', function () {
    const nodeBuf = Buffer.from([0x41, 0x42, 0x43]);
    const b = new util.ByteStringBuffer(nodeBuf);
    assert.strictEqual(b.bytes(), 'ABC');
  });

  it('handles a large Uint8Array (> apply limit) via fallback loop', function () {
    const large = new Uint8Array(70000);
    large.fill(0x61); // 'a'
    const b = new util.ByteStringBuffer(large);
    assert.strictEqual(b.length(), 70000);
  });

  it('copies another ByteStringBuffer (deep copy)', function () {
    const orig = new util.ByteStringBuffer('test');
    const copy = new util.ByteStringBuffer(orig);
    // mutate original after copy
    orig.putByte(0xFF);
    assert.strictEqual(copy.bytes(), 'test');
    assert.strictEqual(copy.read, 0);
  });

  it('accepts a plain object with data & read properties', function () {
    const obj = { data: 'xyz', read: 2 };
    const b = new util.ByteStringBuffer(obj);
    assert.strictEqual(b.data, 'xyz');
    assert.strictEqual(b.read, 2);
  });

  it('_optimizeConstructedString resets the counter after exceeding limit', function () {
    const b = new util.ByteStringBuffer();
    // 5000 bytes > _MAX_CONSTRUCTED_STRING_LENGTH (4096)
    b.putBytes('a'.repeat(5000));
    assert.strictEqual(b._constructedStringLength, 0);
  });

  it('writes a supported 24‑bit integer correctly', function () {
    const b = new util.ByteStringBuffer();
    b.putInt(0x123456, 24);
    assert.strictEqual(b.getBytes(3), '\x12\x34\x56');
  });

  it('throws on unsupported bit length', function () {
    assert.throws(
      () => buf.putInt(0, 12),
      /Only 8, 16, 24, or 32 bits supported: 12/
    );
  });

  it('writes -1 as 0xFF for 8‑bit signed integer', function () {
    const b = new util.ByteStringBuffer();
    b.putSignedInt(-1, 8);
    assert.strictEqual(b.getBytes(1), '\xFF');
  });

  it('returns exactly the requested number of bytes', function () {
    const b = new util.ByteStringBuffer('hello');
    assert.strictEqual(b.getBytes(2), 'he');
    assert.strictEqual(b.read, 2);
  });

  it('returns empty string when count === 0 without moving pointer', function () {
    const b = new util.ByteStringBuffer('world');
    assert.strictEqual(b.getBytes(0), '');
    assert.strictEqual(b.read, 0);
  });

  it('returns all remaining bytes when count is null/undefined and clears buffer', function () {
    const b = new util.ByteStringBuffer('abc');
    assert.strictEqual(b.getBytes(null), 'abc');
    assert.strictEqual(b.isEmpty(), true);
    assert.strictEqual(b.data, '');
    assert.strictEqual(b.read, 0);
  });

  it('pads bytes < 0x10 with a leading zero', function () {
    const b = new util.ByteStringBuffer(new Uint8Array([0x0A, 0x1B, 0xAB, 0xCD]));
    assert.strictEqual(b.toHex(), '0a1babcd');
  });

  it('copy created from another buffer does not share state', function () {
    const orig = new util.ByteStringBuffer('orig');
    const copy = new util.ByteStringBuffer(orig);
    orig.putByte(0xFF);
    assert.strictEqual(copy.bytes(), 'orig');
    assert.strictEqual(copy.read, 0);
  });

  // The following test verifies that binary raw decode does not throw when
  // the output Uint8Array is too small; it should simply write as many bytes
  // as fit and return the number of bytes written.
  it('does not throw when the output Uint8Array is insufficient (binary raw)', function () {
    const out = new Uint8Array(2);
    const written = util.binary.raw.decode('ABC', out, 0);
    assert.strictEqual(typeof written, 'number');
    // At most the length of the output buffer should be written.
    assert.ok(written <= out.length);
  });
});
