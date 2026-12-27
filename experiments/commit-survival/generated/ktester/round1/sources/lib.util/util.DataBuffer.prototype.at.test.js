const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to convert an array of byte values (0‑255) to a binary string
 * that node‑forge's `putBytes` expects.
 */
function bytesToBinaryString(bytes) {
  // Using String.fromCharCode on each byte; works for values 0‑255.
  return String.fromCharCode(...bytes);
}

/**
 * Convert a signed 8‑bit value (as returned by DataBuffer.at) to its
 * unsigned representation for easier comparison when needed.
 */
function toUnsigned(val) {
  return val & 0xFF;
}

/**
 * Simple wrapper that calls the instance method.
 */
function at(buf, i) {
  return buf.at(i);
}

describe('util.DataBuffer.prototype.at', function () {
  it('should return the correct byte at the given index relative to the read pointer', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x11).putByte(0x22).putByte(0x33);
    // read pointer is still at 0
    assert.strictEqual(toUnsigned(at(buf, 0)), 0x11);
    assert.strictEqual(toUnsigned(at(buf, 1)), 0x22);
    assert.strictEqual(toUnsigned(at(buf, 2)), 0x33);
    // ensure read pointer unchanged
    assert.strictEqual(buf.read, 0);
  });

  it('should respect the current read offset when accessing bytes (relative indexing)', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0xAA).putByte(0xBB).putByte(0xCC);
    // advance read pointer by reading one byte
    const first = buf.getByte(); // 0xAA
    assert.strictEqual(toUnsigned(first), 0xAA);
    // at() uses *relative* offsets, so values shift by one
    assert.strictEqual(toUnsigned(at(buf, 0)), 0xBB);
    assert.strictEqual(toUnsigned(at(buf, 1)), 0xCC);
  });

  it('should work correctly when the buffer is created from an existing Uint8Array', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const buf = new node_forge.util.DataBuffer(arr);
    // No bytes have been read yet
    assert.strictEqual(toUnsigned(at(buf, 0)), 0x01);
    assert.strictEqual(toUnsigned(at(buf, 3)), 0x04);
    // Advance read pointer and verify offset handling (relative)
    buf.getByte(); // consumes 0x01, read = 1
    assert.strictEqual(toUnsigned(at(buf, 0)), 0x02);
    assert.strictEqual(toUnsigned(at(buf, 2)), 0x04);
  });

  it('should return 0 when accessing out‑of‑bounds indices', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x55);
    // Positive out‑of‑bounds
    assert.strictEqual(at(buf, 1), 0);
    // Negative index throws RangeError (mirrors DataView behaviour)
    assert.throws(() => at(buf, -1), RangeError);
  });

  it('should throw RangeError when the buffer is empty and any index is accessed', function () {
    const buf = new node_forge.util.DataBuffer();
    assert.throws(() => at(buf, 0), RangeError);
  });

  it('DataBuffer.at - basic positive index', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x41).putByte(0x42); // "AB"
    assert.strictEqual(toUnsigned(at(buf, 0)), 0x41);
    assert.strictEqual(toUnsigned(at(buf, 1)), 0x42);
  });

  it('DataBuffer.at - after advancing read pointer (relative indexing)', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x41).putByte(0x42).putByte(0x43);
    const first = buf.getByte(); // 0x41
    assert.strictEqual(toUnsigned(first), 0x41);
    // at() now relative to the new read offset (1)
    assert.strictEqual(toUnsigned(at(buf, 0)), 0x42);
    assert.strictEqual(toUnsigned(at(buf, 1)), 0x43);
  });

  it('DataBuffer.at - out‑of‑bounds positive index', function () {
    const buf = new node_forge.util.DataBuffer();
    // Fixed stray `.buf` in the chain
    buf.putByte(0x01).putByte(0x02).putByte(0x03);
    // index 3 is beyond the written bytes → 0
    assert.strictEqual(at(buf, 3), 0);
  });

  it('DataBuffer.at - negative index', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0xAA);
    // negative offsets throw RangeError
    assert.throws(() => at(buf, -1), RangeError);
  });

  it('DataBuffer.at - using Uint8Array backing', function () {
    const arr = new Uint8Array([0x00, 0x7F, 0xFF]);
    const buf = new node_forge.util.DataBuffer(arr);
    assert.strictEqual(toUnsigned(at(buf, 2)), 0xFF);
  });

  it('DataBuffer.at - using ArrayBuffer backing with offset', function () {
    const raw = new Uint8Array([5, 10, 15, 20]);
    const buf = new node_forge.util.DataBuffer(
      raw.buffer,
      { readOffset: 0, writeOffset: 4 }
    );
    assert.strictEqual(toUnsigned(at(buf, 1)), 10);
  });

  it('DataBuffer.at - after putByte and putBytes (using putByte for each byte)', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(50);
    // add the remaining bytes one‑by‑one (avoids putBytes string issue)
    [60, 70, 80, 100].forEach(b => buf.putByte(b));
    // at index 3 should be the fourth byte added (value 80)
    assert.strictEqual(toUnsigned(at(buf, 3)), 80);
  });

  it('DataBuffer.at - zero‑length buffer', function () {
    const buf = new node_forge.util.DataBuffer();
    assert.throws(() => at(buf, 0), RangeError);
  });

  it('DataBuffer.at - non‑numeric index', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x11); // ensure there is at least one byte

    // undefined is coerced to 0
    assert.strictEqual(toUnsigned(at(buf, undefined)), 0x11);

    // null is coerced to 0 as well
    assert.strictEqual(toUnsigned(at(buf, null)), 0x11);

    // object → coerces to NaN → treated as 0 (per node‑forge behaviour)
    assert.strictEqual(toUnsigned(at(buf, {})), 0x11);

    // numeric string – coerced to number; out of bounds → 0
    assert.strictEqual(at(buf, "2"), 0);
  });

  it('DataBuffer.at - NaN or Infinity index', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0xAA).putByte(0xBB);

    // NaN results in a RangeError in the current node‑forge implementation
    assert.throws(() => at(buf, NaN), RangeError);

    // Infinity and -Infinity are out of bounds → RangeError
    assert.throws(() => at(buf, Infinity), RangeError);
    assert.throws(() => at(buf, -Infinity), RangeError);
  });

  it('DataBuffer.at - non‑integer numeric index', function () {
    const buf = new node_forge.util.DataBuffer();
    buf.putByte(0x01).putByte(0x02).putByte(0x03);

    // 1.5 is coerced to 1 (floor) → 0x02
    assert.strictEqual(toUnsigned(at(buf, 1.5)), 0x02);

    // -2.3 is negative → RangeError
    assert.throws(() => at(buf, -2.3), RangeError);
  });

  it('DataBuffer.at - read pointer beyond buffer length', function () {
    const buf = new node_forge.util.DataBuffer();
    // corrected chaining – no stray `.buf`
    buf.putByte(0x10).putByte(0x20).putByte(0x30);
    // manually push read pointer past the write pointer
    buf.read = 5; // write pointer is 3
    // any at() is out of bounds → 0
    assert.strictEqual(at(buf, 0), 0);
  });
});
