const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.at', function () {
  let buffer;

  // Create a fresh DataBuffer before each test
  beforeEach(function () {
    // binary string: 0x01 0x02 0x03 0xFF
    const raw = String.fromCharCode(0x01, 0x02, 0x03, 0xFF);
    // Use forge's helper to create a buffer; this returns an object whose prototype
    // is util.DataBuffer.prototype, giving us access to the .at method.
    buffer = node_forge.util.createBuffer(raw, 'raw');
  });

  afterEach(function () {
    // clear reference
    buffer = null;
  });

  it('should return the correct byte for a given index without moving the read pointer', function () {
    // initial read pointer is 0
    assert.strictEqual(buffer.read, 0);
    assert.strictEqual(buffer.at(0), 0x01);
    assert.strictEqual(buffer.at(1), 0x02);
    assert.strictEqual(buffer.at(2), 0x03);
    assert.strictEqual(buffer.at(3), 0xFF);
    // read pointer must remain unchanged
    assert.strictEqual(buffer.read, 0);
  });

  it('should respect the current read offset when accessing bytes', function () {
    // consume the first byte
    const first = buffer.getByte(); // advances read to 1
    assert.strictEqual(first, 0x01);
    assert.strictEqual(buffer.read, 1);

    // now at(0) should point to the original second byte
    assert.strictEqual(buffer.at(0), 0x02);
    assert.strictEqual(buffer.at(1), 0x03);
    assert.strictEqual(buffer.at(2), 0xFF);
    // ensure read pointer still unchanged after at()
    assert.strictEqual(buffer.read, 1);
  });

  it('should throw a RangeError when the index is out of bounds (positive)', function () {
    // buffer length is 4, valid indices are 0‑3
    assert.throws(() => buffer.at(4), RangeError);
    assert.throws(() => buffer.at(100), RangeError);
  });

  it('should throw a RangeError when the index is negative', function () {
    assert.throws(() => buffer.at(-1), RangeError);
  });

  it('should return the correct byte for each index without moving the read pointer', function () {
    // Verify the initial read offset.
    assert.strictEqual(buffer.read, 0);

    // Expected bytes at each position.
    const expected = [0x01, 0x02, 0x03, 0xFF];
    expected.forEach((val, idx) => {
      assert.strictEqual(buffer.at(idx), val, `byte at index ${idx}`);
    });

    // Ensure the read pointer is still at 0.
    assert.strictEqual(buffer.read, 0);
  });

  it('should correctly address newly appended bytes', function () {
    // Append three more bytes.
    buffer.putByte(0xAA).putByte(0xBB).putByte(0xCC);
    // Total length is now 7 bytes.
    const expected = [0x01, 0x02, 0x03, 0xFF, 0xAA, 0xBB, 0xCC];
    expected.forEach((val, idx) => {
      assert.strictEqual(buffer.at(idx), val, `byte at index ${idx} after appending`);
    });
    // Verify that out‑of‑bounds still throws.
    assert.throws(() => buffer.at(7), RangeError);
  });

  it('should respect truncation – bytes removed become out of bounds', function () {
    // Truncate the last two bytes.
    buffer.truncate(2); // removes 0x03 and 0xFF
    // Remaining bytes: 0x01, 0x02
    assert.strictEqual(buffer.at(0), 0x01);
    assert.strictEqual(buffer.at(1), 0x02);
    // Index 2 is now out of bounds.
    assert.throws(() => buffer.at(2), RangeError);
  });
});
