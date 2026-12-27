const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.fillWithByte', function () {
  /** Buffer instance used in each test */
  let buf;

  /** Create a fresh ByteBuffer before every test */
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  /** Clean up after each test (not strictly required but keeps the suite tidy) */
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  it('should fill the buffer with the given byte repeated n times', function () {
    // 0x41 == 'A'
    buf.fillWithByte(0x41, 5);
    const result = buf.bytes(); // binary string

    assert.strictEqual(result.length, 5, 'buffer length should be 5');
    for (let i = 0; i < 5; ++i) {
      assert.strictEqual(
        result.charCodeAt(i),
        0x41,
        `byte at position ${i} should be 0x41`
      );
    }
  });

  it('should return the buffer itself for chaining', function () {
    const ret = buf.fillWithByte(0x42, 3); // 0x42 == 'B'
    assert.strictEqual(ret, buf, 'method should return the same buffer instance');

    // chain multiple calls
    buf
      .fillWithByte(0x43, 2) // 'C'
      .fillWithByte(0x44, 1); // 'D'

    const expected = String.fromCharCode(
      0x42, 0x42, 0x42, // three B's
      0x43, 0x43,       // two C's
      0x44              // one D
    );
    assert.strictEqual(buf.bytes(), expected);
  });

  it('should handle n = 0 without modifying the buffer', function () {
    buf.fillWithByte(0x55, 0);
    assert.strictEqual(buf.bytes(), '', 'buffer should remain empty when n is 0');
  });

  it('should correctly handle a large count', function () {
    const n = 1024;
    buf.fillWithByte(0x7F, n);
    assert.strictEqual(buf.length(), n, `buffer length should be ${n}`);

    const data = buf.bytes();
    // spot‑check first and last byte
    assert.strictEqual(data.charCodeAt(0), 0x7F, 'first byte should be 0x7F');
    assert.strictEqual(
      data.charCodeAt(n - 1),
      0x7F,
      'last byte should be 0x7F'
    );
  });

  it('should work correctly after other writes', function () {
    buf.putByte(0x01);          // start with a single byte 0x01
    buf.fillWithByte(0x02, 2);  // then two bytes of 0x02

    const expected = String.fromCharCode(0x01, 0x02, 0x02);
    assert.strictEqual(buf.bytes(), expected);
  });
});
