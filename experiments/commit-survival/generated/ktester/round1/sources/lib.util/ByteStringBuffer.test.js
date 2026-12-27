const assert = require('assert');
const util = require('node-forge/lib/util');

describe('ByteStringBuffer', function () {
  /*** shared variables ***/
  let buf; // will hold a fresh ByteStringBuffer for each test

  // -------------------------------------------------------------------------
  // Global setup/teardown (none needed for this class but kept for completeness)
  // -------------------------------------------------------------------------
  before(function () {
    // No global initialization required
  });

  after(function () {
    // No global cleanup required
  });

  // -------------------------------------------------------------------------
  // Per‑test setup/teardown
  // -------------------------------------------------------------------------
  beforeEach(function () {
    // start each test with an empty buffer
    buf = new util.ByteStringBuffer();
  });

  afterEach(function () {
    // ensure the buffer reference is cleared between tests
    buf = null;
  });

  // -------------------------------------------------------------------------
  // Tests
  // -------------------------------------------------------------------------

  it('should be empty when constructed without data', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should initialise correctly from a binary string', function () {
    const data = String.fromCharCode(0x41, 0x42, 0x43); // "ABC"
    const b = new util.ByteStringBuffer(data);
    assert.strictEqual(b.length(), 3);
    assert.strictEqual(b.isEmpty(), false);
    assert.strictEqual(b.getByte(), 0x41); // 'A'
    assert.strictEqual(b.getByte(), 0x42); // 'B'
    assert.strictEqual(b.getByte(), 0x43); // 'C'
    assert.strictEqual(b.isEmpty(), true);
  });

  it('should put and get a single byte correctly', function () {
    buf.putByte(0x7F);
    assert.strictEqual(buf.length(), 1);
    assert.strictEqual(buf.getByte(), 0x7F);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should put multiple bytes via putBytes and retrieve them', function () {
    const str = String.fromCharCode(0x01, 0x02, 0x03, 0x04);
    buf.putBytes(str);
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(2), String.fromCharCode(0x01, 0x02));
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getBytes(), String.fromCharCode(0x03, 0x04));
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly put and get big‑endian integers', function () {
    buf.putInt16(0xABCD);
    buf.putInt24(0x123456);
    buf.putInt32(0x89ABCDEF);
    // Expected byte order: AB CD | 12 34 56 | 89 AB CD EF
    const expected = Buffer.from([0xAB, 0xCD, 0x12, 0x34, 0x56, 0x89, 0xAB, 0xCD, 0xEF]).toString('binary');
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should correctly put and get little‑endian integers', function () {
    buf.putInt16Le(0xABCD);
    buf.putInt24Le(0x123456);
    buf.putInt32Le(0x89ABCDEF);
    // Expected byte order: CD AB | 56 34 12 | EF CD AB 89
    const expected = Buffer.from([0xCD, 0xAB, 0x56, 0x34, 0x12, 0xEF, 0xCD, 0xAB, 0x89]).toString('binary');
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should correctly convert to hex representation', function () {
    buf.putBytes(String.fromCharCode(0x0A, 0x1B, 0x2C, 0xFF));
    assert.strictEqual(buf.toHex(), '0a1b2cff');
  });

  it('should copy correctly and remain independent', function () {
    buf.putBytes(String.fromCharCode(0x11, 0x22, 0x33));
    const copy = buf.copy();
    // modify original
    buf.putByte(0x44);
    // copy should stay unchanged
    assert.strictEqual(copy.length(), 3);
    assert.strictEqual(copy.getBytes(), String.fromCharCode(0x11, 0x22, 0x33));
    // original now has 4 bytes
    assert.strictEqual(buf.length(), 4);
  });

  it('should compact after reading', function () {
    buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC, 0xDD));
    buf.getBytes(2); // read first two bytes
    assert.strictEqual(buf.read, 2);
    buf.compact();
    // after compact, data should start at index 0
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.getBytes(), String.fromCharCode(0xCC, 0xDD));
  });

  it('should truncate correctly', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03, 0x04, 0x05));
    buf.truncate(2); // remove last two bytes
    assert.strictEqual(buf.length(), 3);
    assert.strictEqual(buf.getBytes(), String.fromCharCode(0x01, 0x02, 0x03));
  });

  it('should support putInt with valid bit sizes and reject invalid sizes', function () {
    // valid: 8,16,24,32
    buf.putInt(0xAB, 8);
    buf.putInt(0x1234, 16);
    buf.putInt(0x123456, 24);
    buf.putInt(0x89ABCDEF, 32);
    const expected = Buffer.from([0xAB, 0x12, 0x34, 0x12, 0x34, 0x56, 0x89, 0xAB, 0xCD, 0xEF]).toString('binary');
    assert.strictEqual(buf.getBytes(), expected);

    // invalid bit size should throw
    assert.throws(() => {
      buf.putInt(0x01, 12);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should correctly get signed integers', function () {
    // 8‑bit signed -5 => 0xFB
    buf.putSignedInt(-5, 8);
    // 16‑bit signed -300 => 0xFE D4
    buf.putSignedInt(-300, 16);
    // read back
    assert.strictEqual(buf.getSignedInt(8), -5);
    assert.strictEqual(buf.getSignedInt(16), -300);
  });

  it('should correctly report at() and setAt()', function () {
    buf.putBytes(String.fromCharCode(0x10, 0x20, 0x30));
    assert.strictEqual(buf.at(1), 0x20);
    buf.setAt(1, 0xFF);
    assert.strictEqual(buf.at(1), 0xFF);
    // verify underlying bytes
    assert.strictEqual(buf.getBytes(), String.fromCharCode(0x10, 0xFF, 0x30));
  });

  it('should correctly clear the buffer', function () {
    buf.putBytes('abc');
    assert.strictEqual(buf.isEmpty(), false);
    buf.clear();
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.read, 0);
  });

  it('should store a plain string directly', function () {
    const b = new util.ByteStringBuffer('hello');
    assert.strictEqual(b.data, 'hello');
    assert.strictEqual(b.read, 0);
  });

  it('should convert an ArrayBuffer to a binary string (apply works)', function () {
    const arr = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
    const b = new util.ByteStringBuffer(arr.buffer);
    assert.strictEqual(b.data, 'Hello');
    assert.strictEqual(b.read, 0);
  });

  it('should fall back to putByte for large ArrayBuffers', function () {
    // 70 000 bytes – larger than the argument limit for Function.apply
    const large = new Uint8Array(70000);
    for (let i = 0; i < large.length; ++i) {
      large[i] = i % 256;
    }
    const b = new util.ByteStringBuffer(large.buffer);
    assert.strictEqual(b.data.length, 70000);
    // spot‑check first, middle and last bytes
    assert.strictEqual(b.data.charCodeAt(0), 0);
    assert.strictEqual(b.data.charCodeAt(35000), 35000 % 256);
    assert.strictEqual(b.data.charCodeAt(69999), 69999 % 256);
  });

  it('should copy another ByteStringBuffer (or compatible object)', function () {
    const orig = new util.ByteStringBuffer('copy');
    orig.read = 2; // move the read pointer
    const copy = new util.ByteStringBuffer(orig);
    assert.strictEqual(copy.data, 'copy');
    assert.strictEqual(copy.read, 2);
  });

  it('should reset the internal counter after exceeding 4096 bytes', function () {
    // 5000 single‑byte puts – each call adds 1 to the counter
    for (let i = 0; i < 5000; ++i) {
      buf.putBytes('a');
    }
    // after many resets the counter must be < threshold
    assert.ok(buf._constructedStringLength < 4096, 'counter not reset');
    assert.strictEqual(buf.length(), 5000);
  });

  it('should handle zero repetitions without modifying the buffer', function () {
    buf.putBytes('xyz');
    buf.fillWithByte(0x41, 0);
    assert.strictEqual(buf.getBytes(), 'xyz');
  });

  it('should throw when n is a string', function () {
    assert.throws(() => {
      buf.putInt(0x1234, '16');
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('should throw when n is null', function () {
    assert.throws(() => {
      buf.getInt(null);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('returns exactly the requested number of bytes and advances read', function () {
    buf.putBytes('ABC'); // initialise buffer
    const out = buf.getBytes(3);
    assert.strictEqual(out, String.fromCharCode(0x41, 0x42, 0x43));
    assert.strictEqual(buf.read, 3);
  });

  it('returns empty string for count === 0 and does not move read', function () {
    const out = buf.getBytes(0);
    assert.strictEqual(out, '');
    assert.strictEqual(buf.read, 0);
  });

  it('returns the rest of the buffer when count is null/undefined and clears it', function () {
    buf.putBytes('ABCDEF'); // initialise buffer
    const out = buf.getBytes(null);
    assert.strictEqual(out, String.fromCharCode(0x41, 0x42, 0x43, 0x44, 0x45, 0x46));
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.read, 0);
  });

  it('returns all remaining bytes when called without arguments', function () {
    buf.putBytes('AB'); // initialise buffer
    assert.strictEqual(buf.bytes(), 'AB');
    assert.strictEqual(buf.read, 0); // read pointer unchanged
  });

  it('returns up to the requested count without moving the read pointer', function () {
    buf.putBytes('AB'); // initialise buffer
    assert.strictEqual(buf.bytes(5), 'AB');
    assert.strictEqual(buf.read, 0);
  });

  it('should return empty string for an empty buffer', function () {
    assert.strictEqual(buf.toHex(), '');
  });

  it('should prefix a leading zero for values < 0x10', function () {
    buf.putBytes(String.fromCharCode(0x05, 0x0A, 0xFF));
    assert.strictEqual(buf.toHex(), '050aff');
  });

  it('handles %s, %o, escaped %%, and unknown specifiers', function () {
    const out = util.format('%s %o %% %x', 'first', 'second');
    assert.strictEqual(out, 'first second % <?x?>');
  });

  it('substitutes <?> when arguments are missing', function () {
    const out = util.format('%s %s', 'a');
    assert.strictEqual(out, 'a ');
  });

  it('replaces the byte at the given index', function () {
    buf.putBytes(String.fromCharCode(0x00, 0x00, 0x00));
    buf.setAt(1, 0x41);
    assert.strictEqual(buf.at(1), 0x41);
    assert.strictEqual(buf.getBytes(), String.fromCharCode(0x00, 0x41, 0x00));
  });

  it('returns the numeric value of the final byte', function () {
    buf.putBytes(String.fromCharCode(0x10, 0x20, 0x30));
    assert.strictEqual(buf.last(), 0x30);
  });

  it('putByte inserts a single byte without affecting read', function () {
    buf.putByte(0x41);
    assert.strictEqual(buf.data, 'A');
    assert.strictEqual(buf.read, 0);
  });

  it('putBytes appends multiple raw bytes', function () {
    buf.putBytes('\x01\x02\x03');
    assert.strictEqual(buf.data.length, 3);
    assert.strictEqual(buf.data, '\x01\x02\x03');
  });

  it('getByte returns the correct code and advances read', function () {
    buf.putBytes('ABC');
    const val = buf.getByte();
    assert.strictEqual(val, 0x41);
    assert.strictEqual(buf.read, 1);
  });

  it('getInt16 reads big‑endian unsigned integer', function () {
    buf.putBytes('\x01\x02');
    const val = buf.getInt16();
    assert.strictEqual(val, 0x0102);
    assert.strictEqual(buf.read, 2);
  });

  it('getInt16Le reads little‑endian unsigned integer', function () {
    buf.putBytes('\x02\x01');
    const val = buf.getInt16Le();
    assert.strictEqual(val, 0x0102);
    assert.strictEqual(buf.read, 2);
  });

  it('getInt24 reads big‑endian unsigned integer', function () {
    buf.putBytes('\x01\x02\x03');
    const val = buf.getInt24();
    assert.strictEqual(val, 0x010203);
    assert.strictEqual(buf.read, 3);
  });

  it('getInt24Le reads little‑endian unsigned integer', function () {
    buf.putBytes('\x03\x02\x01');
    const val = buf.getInt24Le();
    assert.strictEqual(val, 0x010203);
    assert.strictEqual(buf.read, 3);
  });

  it('getInt32 reads big‑endian unsigned integer', function () {
    buf.putBytes('\x01\x02\x03\x04');
    const val = buf.getInt32();
    assert.strictEqual(val, 0x01020304);
    assert.strictEqual(buf.read, 4);
  });

  it('getInt32Le reads little‑endian unsigned integer', function () {
    buf.putBytes('\x04\x03\x02\x01');
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0x01020304);
    assert.strictEqual(buf.read, 4);
  });

  it('getInt reads 8‑bit integer', function () {
    buf.putBytes('\x7F');
    const val = buf.getInt(8);
    assert.strictEqual(val, 0x7F);
    assert.strictEqual(buf.read, 1);
  });

  it('throws for unsupported bit size (12)', function () {
    assert.throws(() => {
      buf.getInt(12);
    }, /Only 8, 16, 24, or 32 bits supported/);
  });

  it('returns only the available bytes without moving read pointer', function () {
    buf.putBytes('AB');
    assert.strictEqual(buf.bytes(5), 'AB');
    assert.strictEqual(buf.read, 0);
  });

  it('returns all bytes and advances read to the end', function () {
    buf.putBytes('ABC');
    const out = buf.getBytes(10);
    assert.strictEqual(out, 'ABC');
    assert.strictEqual(buf.read, 3);
  });

  it('should reflect the correct state throughout', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);

    buf.putBytes('AB');
    assert.strictEqual(buf.length(), 2);
    assert.strictEqual(buf.isEmpty(), false);

    buf.getByte(); // reads 'A'
    assert.strictEqual(buf.length(), 1);
    assert.strictEqual(buf.isEmpty(), false);

    buf.getBytes(); // reads remaining 'B' and clears
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('truncating more bytes than present empties the buffer', function () {
    buf.putBytes('XYZ');
    buf.truncate(5);
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.read, 0);
  });

  it('leaves the buffer unchanged', function () {
    buf.putBytes('12345');
    buf.compact();
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.getBytes(), '12345');
  });

  it('removes bytes that have been read', function () {
    buf.putBytes('12345');
    buf.getBytes(2); // read "12"
    buf.compact();
    assert.strictEqual(buf.read, 0);
    assert.strictEqual(buf.getBytes(), '345');
  });

  it('should throw a URIError when decoding malformed UTF‑8', function () {
    buf.putByte(0xC0); // start byte without continuation
    assert.throws(() => {
      buf.toString();
    }, URIError);
  });
});
