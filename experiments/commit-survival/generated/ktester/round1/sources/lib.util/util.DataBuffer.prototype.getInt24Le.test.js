const assert = require('assert');
const node_forge = require('node-forge');

describe('util.DataBuffer.prototype.getInt24Le', function () {
  let buffer;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh DataBuffer for every test case
    buffer = new node_forge.util.DataBuffer();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly clear the buffer to avoid accidental state leakage
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  // Runs once after all tests have finished
  after(function () {
    // No global teardown required
  });

  it('should read a 24‑bit little‑endian integer correctly', function () {
    // Bytes: 0x01 (LSB), 0x02, 0x03 (MSB)
    buffer.putByte(0x01).putByte(0x02).putByte(0x03);
    const val = buffer.getInt24Le();

    // Expected value: 0x030201
    assert.strictEqual(val, 0x030201);
    // The read pointer must have advanced by 3 bytes
    assert.strictEqual(buffer.read, 3);
  });

  it('should advance the read pointer by exactly three bytes when reading twice', function () {
    // Fill buffer with six bytes so we can read twice
    buffer.putBytes(String.fromCharCode(0xAA, 0xBB, 0xCC, 0x11, 0x22, 0x33));

    const first = buffer.getInt24Le();   // reads 0xAA,0xBB,0xCC
    const second = buffer.getInt24Le();  // reads 0x11,0x22,0x33

    assert.strictEqual(first, 0xCCBBAA);   // 0xCC B B AA in little‑endian
    assert.strictEqual(second, 0x332211);
    assert.strictEqual(buffer.read, 6);
  });

  it('should correctly round‑trip a value written with putInt24Le', function () {
    const original = 0xAABBCC; // arbitrary 24‑bit value
    buffer.putInt24Le(original);
    // Reset read pointer to the beginning (write pointer is already at 3)
    buffer.read = 0;

    const readBack = buffer.getInt24Le();
    assert.strictEqual(readBack, original);
    assert.strictEqual(buffer.read, 3);
  });

  it('should throw a RangeError when trying to read past the end of the buffer', function () {
    // Buffer contains only two bytes – not enough for a 24‑bit read
    buffer.putByte(0x01).putByte(0x02);

    assert.throws(() => {
      buffer.getInt24Le();
    }, RangeError);
  });
});
