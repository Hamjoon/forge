const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt32', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clear the buffer (good practice, though not required)
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should write a 32‑bit big‑endian integer correctly', function () {
    const intVal = 0x01020304; // 16909060 decimal
    const expected = String.fromCharCode(
      (intVal >>> 24) & 0xFF,
      (intVal >>> 16) & 0xFF,
      (intVal >>> 8) & 0xFF,
      intVal & 0xFF
    );

    // putInt32 should be chainable and return the buffer itself
    const ret = buf.putInt32(intVal);
    assert.strictEqual(ret, buf, 'putInt32 should return the buffer for chaining');

    // The buffer should now contain exactly 4 bytes
    assert.strictEqual(buf.length(), 4, 'buffer length should be 4 after putInt32');

    // Retrieve the raw bytes and compare
    const actual = buf.getBytes();
    assert.strictEqual(actual, expected, 'bytes written should match big‑endian representation');
  });

  it('should correctly handle negative 32‑bit integers (two\'s complement)', function () {
    const intVal = -1; // 0xFFFFFFFF in two’s complement
    const expected = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF);

    buf.putInt32(intVal);

    assert.strictEqual(buf.length(), 4, 'buffer length should be 4 after putInt32 with negative value');
    const actual = buf.getBytes();
    assert.strictEqual(actual, expected, 'negative value should be encoded as 0xFFFFFFFF');
  });

  it('should allow chaining with other buffer methods', function () {
    const intVal = 0x0A0B0C0D;
    const extra = 'AB';
    const expected = String.fromCharCode(
      (intVal >>> 24) & 0xFF,
      (intVal >>> 16) & 0xFF,
      (intVal >>> 8) & 0xFF,
      intVal & 0xFF
    ) + extra;

    // Chain putInt32 with putBytes
    buf.putInt32(intVal).putBytes(extra);

    assert.strictEqual(buf.length(), 6, 'buffer length should reflect both operations');
    const actual = buf.getBytes();
    assert.strictEqual(actual, expected, 'chained operations should produce correct byte sequence');
  });
});
