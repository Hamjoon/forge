const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt32Le', function () {
  /** The buffer used in each test case */
  let buf;

  /** Create a fresh ByteBuffer before each test */
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  /** Ensure the buffer is cleared after each test */
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  it('should write a 32‑bit integer in little‑endian order', function () {
    // 0x01020304 → bytes 04 03 02 01
    const ret = buf.putInt32Le(0x01020304);
    // method should be chainable
    assert.strictEqual(ret, buf, 'putInt32Le should return the buffer itself');

    const hex = buf.toHex(); // hex representation of the internal data
    assert.strictEqual(hex, '04030201', 'Little‑endian byte order is incorrect');
  });

  it('should correctly handle negative 32‑bit integers (two’s complement)', function () {
    // -1 → 0xFFFFFFFF → bytes FF FF FF FF
    buf.putInt32Le(-1);
    const hex = buf.toHex();
    assert.strictEqual(hex, 'ffffffff', 'Negative integer not encoded as two’s complement');
  });

  it('should allow chaining with other put methods', function () {
    // Write two integers sequentially and verify the combined output
    buf.putInt32Le(0x0a0b0c0d).putInt32Le(0x11223344);
    const hex = buf.toHex();
    // Expected: 0d0c0b0a 44 33 22 11
    assert.strictEqual(hex, '0d0c0b0a44332211', 'Chaining putInt32Le produced unexpected bytes');
  });
});
