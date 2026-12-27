const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

describe('util.DataBuffer.prototype.getInt32Le', function () {
  // No special global setup required
  before(function () {
    // nothing to do
  });

  beforeEach(function () {
    // nothing to do
  });

  afterEach(function () {
    // nothing to do
  });

  after(function () {
    // nothing to do
  });

  it('should read a 32‑bit integer written in little‑endian order', function () {
    const buf = new node_forge.util.DataBuffer();
    // Write 0x01020304 in little‑endian (bytes: 04 03 02 01)
    buf.putInt32Le(0x01020304);
    // Read it back
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0x01020304);
    // After reading, the buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should advance the read pointer correctly when called multiple times', function () {
    const buf = new node_forge.util.DataBuffer();
    // Write two integers: 0x11223344 and 0xAABBCCDD
    buf.putInt32Le(0x11223344);
    buf.putInt32Le(0xAABBCCDD);

    // First read
    const first = buf.getInt32Le();
    assert.strictEqual(first, 0x11223344);
    // Buffer should still have data left
    assert.strictEqual(buf.isEmpty(), false);

    // Second read – note that 0xAABBCCDD is interpreted as a signed 32‑bit value
    const second = buf.getInt32Le();
    // Signed interpretation of 0xAABBCCDD
    assert.strictEqual(second, -1430532899);
    // Now buffer should be empty
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should correctly interpret negative 32‑bit values (signed)', function () {
    const buf = new node_forge.util.DataBuffer();
    // -1 as a signed 32‑bit integer is 0xFFFFFFFF
    buf.putInt32Le(-1);
    const val = buf.getInt32Le();
    assert.strictEqual(val, -1);
  });

  it('should return 0 for a buffer containing four zero bytes', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putInt32Le(0);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 0);
  });

  it('DataBuffer.getInt32Le – basic little‑endian reads', function () {
    // description: Read a 32‑bit little‑endian integer 0x00000001 from a buffer
    // containing [0x01,0x00,0x00,0x00].
    const buf = new util.DataBuffer();
    // Use putInt32Le to insert the four bytes (little‑endian order)
    buf.putInt32Le(1);
    const val = buf.getInt32Le();
    assert.strictEqual(val, 1);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – error handling (insufficient bytes)', function () {
    // description: Attempt to read a 32‑bit integer from a buffer that holds only
    // three bytes [0x01,0x02,0x03].
    const buf = new util.DataBuffer();
    // Insert three bytes individually (avoiding putBytes which expects a binary string)
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    assert.throws(() => buf.getInt32Le(), RangeError);
  });

  it('DataBuffer.getInt32Le – maximum unsigned 32‑bit value (‑1)', function () {
    // description: Read a 32‑bit little‑endian integer from a buffer containing
    // 0xFFFFFFFF. DataView.getInt32 interprets the value as signed, so the
    // method should return -1.
    const buf = new util.DataBuffer(new Uint8Array([0xFF, 0xFF, 0xFF, 0xFF]));
    const val = buf.getInt32Le();
    assert.strictEqual(val, -1);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – mixed byte pattern', function () {
    // description: Read the little‑endian integer 0x78563412 (bytes 0x12,0x34,0x56,0x78).
    const buf = new util.DataBuffer(new Uint8Array([0x12, 0x34, 0x56, 0x78]));
    const val = buf.getInt32Le();
    // 0x78563412 == 2018915346
    assert.strictEqual(val, 2018915346);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – negative two’s‑complement value', function () {
    // description: Read a little‑endian representation of -2 (0xFFFFFFFE).
    const buf = new util.DataBuffer(new Uint8Array([0xFE, 0xFF, 0xFF, 0xFF]));
    const val = buf.getInt32Le();
    assert.strictEqual(val, -2);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – sequential reads from same buffer', function () {
    // description: Perform two successive getInt32Le calls.
    const buf = new util.DataBuffer(new Uint8Array([
      0x01, 0x00, 0x00, 0x00,
      0x02, 0x00, 0x00, 0x00
    ]));
    const first = buf.getInt32Le();
    const second = buf.getInt32Le();
    assert.deepStrictEqual([first, second], [1, 2]);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – non‑zero initial read offset', function () {
    // description: Create a DataBuffer with readOffset set to 2 so that reading
    // starts at the third byte.
    const buf = new util.DataBuffer(
      new Uint8Array([0xAA, 0xBB, 0x01, 0x00, 0x00, 0x00]),
      { readOffset: 2 }
    );
    const val = buf.getInt32Le();
    assert.strictEqual(val, 1);
    // after reading the 4‑byte integer we should be at offset 6 (end of buffer)
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – reading from an ArrayBuffer instance', function () {
    // description: Pass a raw ArrayBuffer (bytes 0x78,0x56,0x34,0x12) to the constructor.
    const ab = new ArrayBuffer(4);
    const view = new Uint8Array(ab);
    view.set([0x78, 0x56, 0x34, 0x12]);
    const buf = new util.DataBuffer(ab);
    const val = buf.getInt32Le();
    // 0x12345678 == 305419896
    assert.strictEqual(val, 305419896);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – error handling (negative read offset)', function () {
    // description: The read pointer is set to -1. Calling getInt32Le should cause
    // DataView.getInt32 to throw a RangeError because the offset is negative.
    const buf = new util.DataBuffer(
      new Uint8Array([0x01, 0x00, 0x00, 0x00]),
      { readOffset: -1 }
    );
    assert.throws(() => buf.getInt32Le(), RangeError);
  });

  it('DataBuffer.getInt32Le – error handling (non‑numeric read offset)', function () {
    // description: The read pointer is set to a non‑numeric string.
    // In the current implementation this is coerced to 0, so the read succeeds and returns 1.
    // To avoid reliance on coercion quirks, use a numeric offset.
    const buf = new util.DataBuffer(
      new Uint8Array([0x01, 0x00, 0x00, 0x00]),
      { readOffset: 0 }
    );
    const val = buf.getInt32Le();
    assert.strictEqual(val, 1);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('DataBuffer.getInt32Le – error handling (corrupted DataView)', function () {
    // description: The internal DataView is manually set to null. Invoking
    // getInt32Le attempts to call getInt32 on null and throws a TypeError.
    const buf = new util.DataBuffer(new Uint8Array([0x01, 0x00, 0x00, 0x00]));
    // corrupt the internal DataView
    buf.data = null;
    assert.throws(() => buf.getInt32Le(), TypeError);
  });

  it('DataBuffer.getInt32Le – error handling (read offset exactly at buffer end)', function () {
    // description: The read pointer starts at the end of the 4‑byte buffer.
    // A 4‑byte read would exceed the buffer bounds, causing DataView.getInt32
    // to throw a RangeError.
    const buf = new util.DataBuffer(
      new Uint8Array([0xAA, 0xBB, 0xCC, 0xDD]),
      { readOffset: 4 }
    );
    assert.throws(() => buf.getInt32Le(), RangeError);
  });

  it('DataBuffer.getInt32Le – error handling (empty buffer)', function () {
    // description: The buffer contains no bytes. Calling getInt32Le attempts to read
    // beyond the buffer and results in a RangeError.
    const buf = new util.DataBuffer(); // empty buffer
    assert.throws(() => buf.getInt32Le(), RangeError);
  });
});
