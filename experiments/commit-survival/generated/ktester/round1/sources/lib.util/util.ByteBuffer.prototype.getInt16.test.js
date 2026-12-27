const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.getInt16', function () {
  // Helper to create a ByteBuffer from an array of byte values (0‑255)
  function bufferFromBytes(bytes) {
    // Convert the byte array to a binary‑encoded string
    const str = String.fromCharCode.apply(null, bytes);
    // util.createBuffer returns a ByteBuffer (ByteStringBuffer)
    return node_forge.util.createBuffer(str);
  }

  let buf; // will hold the fresh buffer for each test

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    // Initialise a fresh buffer before each test case.
    // The concrete contents are set inside each test.
    buf = null;
  });

  afterEach(function () {
    // Ensure the buffer reference is cleared so GC can reclaim memory.
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should read a big‑endian uint16 correctly and advance the read pointer', function () {
    // Bytes: 0x01 0x02 0xFF
    buf = bufferFromBytes([0x01, 0x02, 0xFF]);

    const val = buf.getInt16(); // expect 0x0102 = 258
    assert.strictEqual(val, 0x0102, 'getInt16 did not return the expected value');

    // After reading two bytes, the next byte should be 0xFF
    const nextByte = buf.getByte();
    assert.strictEqual(nextByte, 0xFF, 'read pointer was not advanced by 2 bytes');
  });

  it('should correctly handle zero values', function () {
    // Bytes: 0x00 0x00 0x7A
    buf = bufferFromBytes([0x00, 0x00, 0x7A]);

    const val = buf.getInt16(); // expect 0
    assert.strictEqual(val, 0, 'getInt16 should return 0 for two zero bytes');

    // Verify pointer moved past the two zero bytes
    const nextByte = buf.getByte();
    assert.strictEqual(nextByte, 0x7A, 'pointer not advanced correctly after zero bytes');
  });

  it('should return NaN when there are not enough bytes left', function () {
    // Only one byte in the buffer
    buf = bufferFromBytes([0xAB]);

    const val = buf.getInt16(); // insufficient data → NaN
    assert.ok(Number.isNaN(val), 'getInt16 should return NaN when data is insufficient');
  });

  it('should correctly interpret values > 0x7FFF (high bit set)', function () {
    // Bytes: 0xFF 0xFE (65534)
    buf = bufferFromBytes([0xFF, 0xFE]);

    const val = buf.getInt16();
    // 0xFFFE = 65534 (still a positive number in unsigned sense)
    assert.strictEqual(val, 0xFFFE, 'getInt16 did not correctly read high‑bit value');
  });

  it('should work on a buffer created via the ByteBuffer constructor directly', function () {
    // Directly use the constructor (exposed as util.ByteBuffer)
    const raw = String.fromCharCode(0x12, 0x34);
    const directBuf = new node_forge.util.ByteBuffer(raw);

    const val = directBuf.getInt16();
    assert.strictEqual(val, 0x1234, 'ByteBuffer constructed directly should behave the same');
  });

    it('should treat a missing second byte as 0 (result 256)', function () {
        // Only one byte: 0x01
        buf = bufferFromBytes([0x01]);
    
        const val = buf.getInt16(); // 0x01 << 8 == 256
        assert.strictEqual(val, 256, 'Expected 256 when second byte is missing');
      });

    it('should read the maximum unsigned 16‑bit value (0xFFFF)', function () {
        buf = bufferFromBytes([0xFF, 0xFF]);
    
        const val = buf.getInt16();
        assert.strictEqual(val, 0xFFFF, 'Failed to read 0xFFFF');
      });

    it('should correctly interpret values with the high‑order bit set', function () {
        buf = bufferFromBytes([0x80, 0x00]);
    
        const val = buf.getInt16();
        assert.strictEqual(val, 0x8000, 'Failed to read 0x8000');
      });

    it('should allow sequential reads from a larger buffer', function () {
        buf = bufferFromBytes([0x01, 0x02, 0x03, 0x04]);
    
        const first = buf.getInt16(); // reads 0x01 0x02
        assert.strictEqual(first, 0x0102, 'First read incorrect');
    
        const second = buf.getInt16(); // reads 0x03 0x04
        assert.strictEqual(second, 0x0304, 'Second read incorrect');
      });

    it('should read correctly after a preceding getByte()', function () {
        buf = bufferFromBytes([0xAA, 0xBB, 0xCC]);
    
        // Consume one byte.
        const consumed = buf.getByte();
        assert.strictEqual(consumed, 0xAA, 'First byte consumption failed');
    
        // Now read the next two bytes as uint16.
        const val = buf.getInt16(); // 0xBBCC == 48076
        assert.strictEqual(val, 0xBBCC, 'Incorrect value after consuming one byte');
      });

    it('should return 0 when the buffer is empty', function () {
        buf = bufferFromBytes([]); // no data
    
        const val = buf.getInt16();
        assert.strictEqual(val, 0, 'Empty buffer should yield 0');
      });

    it('should work with a Uint8Array backing', function () {
        const arr = new Uint8Array([0x12, 0x34]);
        buf = node_forge.util.createBuffer(arr); // ByteStringBuffer handles Uint8Array
    
        const val = buf.getInt16(); // 0x1234 == 4660
        assert.strictEqual(val, 0x1234, 'Uint8Array backing not read correctly');
      });

    it('should retain the read pointer when a buffer is copied', function () {
        buf = bufferFromBytes([0x01, 0x02, 0x03, 0x04]);
    
        // Consume one byte.
        buf.getByte();
    
        // Create a copy; the copy should start at the same read offset.
        const copy = buf.copy();
    
        const val = copy.getInt16(); // reads 0x02 0x03 => 0x0203 == 515
        assert.strictEqual(val, 0x0203, 'Copy did not preserve read pointer');
      });

    it('should correctly read bytes from a UTF‑8 encoded string', function () {
        // U+0100 encoded in UTF‑8 => 0xC4 0x80
        buf = node_forge.util.createBuffer('\u0100', 'utf8');
    
        const val = buf.getInt16(); // 0xC480 == 50304
        assert.strictEqual(val, 0xC480, 'UTF‑8 bytes not read as expected');
      });

    it('should throw TypeError when called with undefined this', function () {
        assert.throws(
          () => {
            // Directly invoke the prototype method without a context.
            node_forge.util.ByteStringBuffer.prototype.getInt16();
          },
          TypeError,
          'Expected TypeError for undefined this'
        );
      });

    it('should throw TypeError when called on a plain object without data', function () {
        assert.throws(
          () => {
            node_forge.util.ByteStringBuffer.prototype.getInt16.call({});
          },
          TypeError,
          'Expected TypeError for object lacking data property'
        );
      });

    it('should throw TypeError when buffer.data is set to null', function () {
        buf = bufferFromBytes([0x00]);
        buf.data = null; // corrupt the internal state
    
        assert.throws(
          () => {
            buf.getInt16();
          },
          TypeError,
          'Expected TypeError when data is null'
        );
      });

    it('should throw TypeError when buffer.data is a non‑string primitive', function () {
        buf = bufferFromBytes([0x00]);
        buf.data = 12345; // invalid type
    
        assert.throws(
          () => {
            buf.getInt16();
          },
          TypeError,
          'Expected TypeError when data is a number'
        );
      });

    it('should throw TypeError when buffer.data is an object without charCodeAt', function () {
        buf = bufferFromBytes([0x00]);
        buf.data = {}; // object lacking charCodeAt
    
        assert.throws(
          () => {
            buf.getInt16();
          },
          TypeError,
          'Expected TypeError when data lacks charCodeAt'
        );
      });

    it('should work on a buffer constructed directly via the ByteBuffer constructor', function () {
        const raw = String.fromCharCode(0x12, 0x34);
        const directBuf = new node_forge.util.ByteBuffer(raw);
    
        const val = directBuf.getInt16();
        assert.strictEqual(val, 0x1234, 'Direct ByteBuffer construction failed');
      });
});
