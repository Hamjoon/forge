const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt16', function () {
  let buf;

  // Runs once before the suite starts
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clear the buffer (good practice, though not strictly needed)
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after the suite finishes
  after(function () {
    // No global teardown required
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    // 0x1234 => bytes 0x12, 0x34
    buf.putInt16(0x1234);
    const bytes = buf.getBytes(); // binary string
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0x12);
    assert.strictEqual(bytes.charCodeAt(1), 0x34);
  });

  it('should correctly handle negative numbers (two’s complement)', function () {
    // -1 should become 0xFFFF
    buf.putInt16(-1);
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0xFF);
    assert.strictEqual(bytes.charCodeAt(1), 0xFF);
  });

  it('should be chainable and preserve order for multiple calls', function () {
    // Write two integers sequentially
    buf.putInt16(0xABCD).putInt16(0x0102);
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 4);
    // First integer: 0xAB, 0xCD
    assert.strictEqual(bytes.charCodeAt(0), 0xAB);
    assert.strictEqual(bytes.charCodeAt(1), 0xCD);
    // Second integer: 0x01, 0x02
    assert.strictEqual(bytes.charCodeAt(2), 0x01);
    assert.strictEqual(bytes.charCodeAt(3), 0x02);
  });

  it('should not modify the read pointer when retrieving bytes via .bytes()', function () {
    // Write a value, then read using .bytes() (non‑destructive)
    buf.putInt16(0x0A0B);
    const snapshot = buf.bytes(); // should return the whole buffer without clearing
    assert.strictEqual(snapshot.length, 2);
    assert.strictEqual(snapshot.charCodeAt(0), 0x0A);
    assert.strictEqual(snapshot.charCodeAt(1), 0x0B);

    // The internal read pointer should still be at 0
    // Getting the bytes now should return the same data
    const bytes = buf.getBytes();
    assert.strictEqual(bytes.length, 2);
    assert.strictEqual(bytes.charCodeAt(0), 0x0A);
    assert.strictEqual(bytes.charCodeAt(1), 0x0B);
  });

    it('should mask values larger than 16 bits (lower 16 bits are used)', function () {
        // 0x12345 => lower 16 bits = 0x2345
        buf.putInt16(0x12345);
        const bytes = buf.getBytes();
        assert.strictEqual(bytes.length, 2);
        assert.strictEqual(bytes.charCodeAt(0), 0x23);
        assert.strictEqual(bytes.charCodeAt(1), 0x45);
      });

    it('should correctly encode a range of edge cases using a table‑driven test', function () {
        // Table: [input integer, expected high byte, expected low byte]
        const cases = [
          [0x0000, 0x00, 0x00],
          [0x0001, 0x00, 0x01],
          [0x00FF, 0x00, 0xFF],
          [0xFF00, 0xFF, 0x00],
          [0xFFFF, 0xFF, 0xFF],
          [-0x0001, 0xFF, 0xFF], // -1 => 0xFFFF
          [-0x8000, 0x80, 0x00], // -32768 => 0x8000
          [-0x8001, 0x7F, 0xFF]  // -32769 => 0x7FFF (masked)
        ];
    
        cases.forEach(([value, hi, lo]) => {
          // Reset buffer for each iteration.
          buf.clear();
          buf.putInt16(value);
          const out = buf.getBytes();
          assert.strictEqual(out.length, 2, `length for value ${value}`);
          assert.strictEqual(out.charCodeAt(0), hi, `high byte for ${value}`);
          assert.strictEqual(out.charCodeAt(1), lo, `low byte for ${value}`);
        });
      });
});
