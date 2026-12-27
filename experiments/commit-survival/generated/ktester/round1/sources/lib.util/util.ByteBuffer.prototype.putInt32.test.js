const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putInt32', function () {
  // buffer instance used in each test
  let buf;

  // -------------------------------------------------------------------------
  // Lifecycle hooks
  // -------------------------------------------------------------------------
  before(function () {
    // No global setup needed for these tests
  });

  beforeEach(function () {
    // Create a fresh ByteBuffer before each test case
    buf = new node_forge.util.ByteBuffer();
  });

  afterEach(function () {
    // Ensure the buffer is cleared so it does not affect subsequent tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  after(function () {
    // No global teardown required
  });

  // -------------------------------------------------------------------------
  // Test cases
  // -------------------------------------------------------------------------
  it('writes a 32‑bit integer in big‑endian order and returns the buffer', function () {
    // 0x12345678 => bytes: 12 34 56 78
    const ret = buf.putInt32(0x12345678);

    // the method should be chainable
    assert.strictEqual(ret, buf, 'putInt32 should return the buffer instance');

    // Verify the hexadecimal representation
    assert.strictEqual(buf.toHex(), '12345678', 'hex output should match big‑endian order');

    // Verify the raw binary string bytes
    const bytes = buf.getBytes(); // consumes the buffer
    assert.strictEqual(bytes.length, 4, 'should have written exactly 4 bytes');
    assert.strictEqual(bytes.charCodeAt(0), 0x12);
    assert.strictEqual(bytes.charCodeAt(1), 0x34);
    assert.strictEqual(bytes.charCodeAt(2), 0x56);
    assert.strictEqual(bytes.charCodeAt(3), 0x78);
  });

  it('handles negative integers using two\'s complement representation', function () {
    // -1 should be encoded as 0xFFFFFFFF
    buf.putInt32(-1);
    assert.strictEqual(buf.toHex(), 'ffffffff', 'negative -1 should become all 0xFF bytes');
  });

  it('correctly writes zero and the maximum unsigned 32‑bit value', function () {
    // Zero
    buf.putInt32(0);
    assert.strictEqual(buf.toHex(), '00000000', 'zero should be four 0x00 bytes');

    // Reset buffer for next value
    buf.clear();

    // Maximum unsigned 32‑bit value (0xFFFFFFFF)
    buf.putInt32(0xFFFFFFFF);
    assert.strictEqual(buf.toHex(), 'ffffffff', 'max unsigned 32‑bit should be all 0xFF');
  });

    it('appends bytes when called multiple times', function () {
        buf.putInt32(0x01020304).putInt32(0xAABBCCDD);
        // Expect eight bytes total
        assert.strictEqual(buf.length(), 8, 'buffer length should be 8 after two calls');
        assert.strictEqual(buf.toHex(), '01020304aabbccdd',
          'hex output should reflect concatenated big‑endian values');
      });

    it('only lower 32 bits are used when a larger number is supplied', function () {
        // 0x1FFFFFFFF (33‑bit) -> lower 32 bits are 0xFFFFFFFF
        const large = 0x1FFFFFFFF; // 8589934591
        buf.putInt32(large);
        assert.strictEqual(buf.toHex(), 'ffffffff',
          'only the low 32 bits should be written');
      });

    it('maintains correct length after clear and reuse', function () {
        buf.putInt32(0xDEADBEEF);
        assert.strictEqual(buf.length(), 4, 'length should be 4 after one write');
        buf.clear();
        assert.strictEqual(buf.length(), 0, 'length should be 0 after clear');
    
        // Re‑use after clear
        buf.putInt32(0x0BADF00D);
        assert.strictEqual(buf.length(), 4, 'length should be 4 after reuse');
        assert.strictEqual(buf.toHex(), '0badf00d',
          'hex output after reuse should match the new value');
      });
});
