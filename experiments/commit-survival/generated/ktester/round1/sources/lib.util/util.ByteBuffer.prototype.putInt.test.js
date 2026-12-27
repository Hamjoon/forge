const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt', function () {
  let buf;

  // Create a fresh ByteBuffer before each test
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // No special global setup needed
  before(function () {});

  // No special per‑test teardown needed
  afterEach(function () {});

  // No special global teardown needed
  after(function () {});

  it('should write a 8‑bit integer in big‑endian order', function () {
    const val = 0x7F; // 127
    const ret = buf.putInt(val, 8);
    // chaining: putInt should return the buffer itself
    assert.strictEqual(ret, buf, 'putInt should be chainable');

    const expected = String.fromCharCode(val);
    assert.strictEqual(buf.getBytes(), expected, '8‑bit output mismatch');
  });

  it('should write a 16‑bit integer in big‑endian order', function () {
    const val = 0xABCD;
    buf.putInt(val, 16);
    const expected = String.fromCharCode(0xAB) + String.fromCharCode(0xCD);
    assert.strictEqual(buf.getBytes(), expected, '16‑bit output mismatch');
  });

  it('should write a 24‑bit integer in big‑endian order', function () {
    const val = 0x112233;
    buf.putInt(val, 24);
    const expected =
      String.fromCharCode(0x11) +
      String.fromCharCode(0x22) +
      String.fromCharCode(0x33);
    assert.strictEqual(buf.getBytes(), expected, '24‑bit output mismatch');
  });

  it('should write a 32‑bit integer in big‑endian order', function () {
    const val = 0x12345678;
    buf.putInt(val, 32);
    // util.int32ToBytes produces the same binary string representation
    const expected = node_forge.util.int32ToBytes(val);
    assert.strictEqual(buf.getBytes(), expected, '32‑bit output mismatch');
  });

  it('should throw an error for unsupported bit sizes', function () {
    assert.throws(() => {
      buf.putInt(0x1234, 12); // 12 is not allowed
    }, /Only 8, 16, 24, or 32 bits supported/);
  });
});
