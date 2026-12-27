const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt24', function () {
  let buf;

  beforeEach(function () {
    // Create a fresh ByteBuffer for every test
    // util.createBuffer returns a ByteBuffer (ByteStringBuffer) instance
    buf = node_forge.util.createBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared so that no state leaks between tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should read a 24‑bit integer written in big‑endian order', function () {
    // 0x010203 = 66051 decimal
    const value = 0x010203;
    // Write the integer using the putInt24 method
    buf.putInt24(value);
    const read = buf.getInt24();
    assert.strictEqual(read, value, 'getInt24 should return the same value that was put');
  });

  it('should advance the read pointer by three bytes', function () {
    // Write two 24‑bit integers sequentially
    const first = 0x0A0B0C; // 657420
    const second = 0x0D0E0F; // 855887
    buf.putInt24(first);
    buf.putInt24(second);

    // After reading the first integer, the read pointer should be at offset 3
    const readFirst = buf.getInt24();
    assert.strictEqual(readFirst, first, 'first read value matches');

    // The next read should return the second integer
    const readSecond = buf.getInt24();
    assert.strictEqual(readSecond, second, 'second read value matches');
  });

  it('should correctly interpret the three bytes as big‑endian', function () {
    // Manually put three bytes: 0xAA, 0xBB, 0xCC
    buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC));
    const expected = (0xAA << 16) ^ (0xBB << 8) ^ 0xCC; // 0xAABBCC = 11189196
    const result = buf.getInt24();
    assert.strictEqual(result, expected, 'bytes are interpreted as big‑endian 24‑bit integer');
  });

  it('should return 0 when reading beyond the buffer length', function () {
    // Buffer is empty – getInt24 should attempt to read three bytes that do not exist
    const result = buf.getInt24();
    assert.strictEqual(result, 0, 'reading past end of buffer yields 0');
  });

  it('basic big‑endian read: should return 0x010203 (66051) and advance pointer', function () {
    // buffer: 0x01 0x02 0x03
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    const result = buf.getInt24();
    assert.strictEqual(result, 66051, 'value read must match written bytes');
    // read pointer should now be 3 (implicitly verified by next read returning 0)
    assert.strictEqual(buf.getInt24(), 0, 'subsequent read past data yields 0');
  });

  it('read after prior consumption: should read 0xBBCCDD after one getByte()', function () {
    // buffer: AA BB CC DD EE FF
    buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF));
    // consume first byte (0xAA)
    const consumed = buf.getByte();
    assert.strictEqual(consumed, 0xAA);
    // now read next three bytes as a 24‑bit integer
    const result = buf.getInt24();
    assert.strictEqual(result, 0xBBCCDD, 'value should be read from bytes 1‑3');
    // pointer should be at 4 now
    assert.strictEqual(buf.read, 4);
  });

  it('insufficient bytes (2 bytes only): should return combined value and still move pointer', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02)); // only two bytes
    const result = buf.getInt24();
    // With only two bytes, getInt24 forms a value from the available bytes:
    // (0x01 << 16) | (0x02 << 8) = 0x010200 = 66048
    assert.strictEqual(result, 66048, 'reading with too few bytes yields combined value');
    // pointer advanced by 3 even though data was missing
    assert.strictEqual(buf.read, 3);
  });

  it('empty buffer: should return 0 and advance pointer', function () {
    const result = buf.getInt24(); // nothing written
    assert.strictEqual(result, 0, 'empty buffer yields 0');
    assert.strictEqual(buf.read, 3, 'read pointer moves forward by 3');
  });

  it('maximum 24‑bit value: should return 0xFFFFFF (16777215)', function () {
    buf.putBytes(String.fromCharCode(0xFF, 0xFF, 0xFF));
    const result = buf.getInt24();
    assert.strictEqual(result, 0xFFFFFF, 'maximum unsigned 24‑bit integer');
  });

  it('read pointer independence: two successive reads return different values', function () {
    // buffer: 11 22 33 44 55 66
    buf.putBytes(String.fromCharCode(0x11, 0x22, 0x33, 0x44, 0x55, 0x66));
    const first = buf.getInt24();
    const second = buf.getInt24();
    assert.strictEqual(first, 0x112233, 'first 24‑bit integer');
    assert.strictEqual(second, 0x445566, 'second 24‑bit integer');
  });

  it('round‑trip with putInt24: should read back the same value', function () {
    const value = 0x0A0B0C; // 658188
    buf.putInt24(value);
    // reset read pointer to start
    buf.read = 0;
    const result = buf.getInt24();
    assert.strictEqual(result, value, 'value read must equal value written');
    assert.strictEqual(buf.read, 3, 'read pointer ends at 3');
  });

  it('second read beyond buffer returns 0: pointer continues to advance', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    const first = buf.getInt24();
    assert.strictEqual(first, 0x010203);
    const second = buf.getInt24(); // beyond end
    assert.strictEqual(second, 0, 'second read yields 0');
    assert.strictEqual(buf.read, 6, 'read pointer after two reads is 6');
  });

  it('handling of high‑byte values (>127): should interpret 0x80FF01 correctly', function () {
    buf.putBytes(String.fromCharCode(0x80, 0xFF, 0x01));
    const result = buf.getInt24();
    assert.strictEqual(result, 0x80FF01, 'high‑byte values must be handled');
  });

  it('reading from Unicode characters (charCode > 255): should compute 0x01000102', function () {
    // string contains characters with codes 256, 1, 2
    buf.putBytes('\u0100\u0001\u0002');
    const result = buf.getInt24();
    assert.strictEqual(result, 0x01000102, 'char codes >255 are used as‑is');
  });

  it('after truncation of trailing bytes: should read remaining 0xAABBCC', function () {
    // six bytes, then truncate to keep first three
    buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF));
    buf.truncate(3); // removes last three bytes
    const result = buf.getInt24();
    assert.strictEqual(result, 0xAABBCC, 'truncated buffer yields correct value');
  });

  it('exception when internal data is null: should throw TypeError', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    buf.data = null;
    assert.throws(() => buf.getInt24(), TypeError, 'null data should cause TypeError');
  });

  it('exception when internal data is undefined: should throw TypeError', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    delete buf.data; // makes it undefined
    assert.throws(() => buf.getInt24(), TypeError, 'undefined data should cause TypeError');
  });

  it('exception when data is a number: should throw TypeError', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    buf.data = 12345; // not a string
    assert.throws(() => buf.getInt24(), TypeError, 'numeric data should cause TypeError');
  });

  it('exception when data is a plain object: should throw TypeError', function () {
    buf.putBytes(String.fromCharCode(0x01, 0x02, 0x03));
    buf.data = {}; // object without charCodeAt
    assert.throws(() => buf.getInt24(), TypeError, 'object data should cause TypeError');
  });

  it('exception when charCodeAt is overridden to throw: should propagate the Error', function () {
    const originalCharCodeAt = String.prototype.charCodeAt;
    try {
      String.prototype.charCodeAt = function (idx) {
        if (idx === 1) {
          throw new Error('forced error at index 1');
        }
        return originalCharCodeAt.call(this, idx);
      };
      // Buffer with three normal bytes – the error will be triggered on the second byte.
      buf.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC));
      assert.throws(() => buf.getInt24(), /forced error at index 1/, 'custom error should propagate');
    } finally {
      // Restore the original method so later tests are unaffected
      String.prototype.charCodeAt = originalCharCodeAt;
    }
  });
});
