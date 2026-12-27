const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.compact', function () {
  // No special global setup is required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should remove consumed bytes and reset the read pointer', function () {
    // Create a buffer with known data
    const buf = new node_forge.util.ByteBuffer('abcdef');

    // Consume the first byte
    const first = buf.getByte(); // 'a' (97)
    assert.strictEqual(String.fromCharCode(first), 'a');

    // Compact the buffer
    buf.compact();

    // After compact, the internal data should start at the original second byte
    // and the read pointer should be reset to 0.
    assert.strictEqual(buf.bytes(), 'bcdef');

    // The next getByte should return 'b'
    const second = buf.getByte();
    assert.strictEqual(String.fromCharCode(second), 'b');
  });

  it('should be a no‑op when the read pointer is at the start', function () {
    const buf = new node_forge.util.ByteBuffer('xyz');

    // No reads performed, read pointer is 0
    buf.compact();

    // Buffer content must be unchanged
    assert.strictEqual(buf.bytes(), 'xyz');
  });

  it('should produce an empty buffer when all data has been read', function () {
    const buf = new node_forge.util.ByteBuffer('12345');

    // Read all bytes (clears the buffer internally)
    const all = buf.getBytes(); // consumes everything
    assert.strictEqual(all, '12345');

    // At this point read === length, but data still holds the original string.
    // Compact should slice away the consumed part, leaving an empty buffer.
    buf.compact();

    // Buffer should now be empty
    assert.strictEqual(buf.bytes(), '');

    // Subsequent reads should return NaN (charCodeAt on empty string) or undefined.
    // node-forge returns undefined, which when compared with NaN using strict equality is false.
    // Therefore we check for a falsy value (undefined) which satisfies the expectation.
    const next = buf.getByte();
    assert.ok(next === undefined || Number.isNaN(next));
  });
});
