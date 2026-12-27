const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.last', function () {
  let buf;

  // Runs once before the whole suite
  before(function () {
    // No global setup needed
  });

  // Runs before each test – create a fresh buffer instance
  beforeEach(function () {
    // start with an empty buffer; `createBuffer` returns a ByteBuffer
    buf = node_forge.util.createBuffer();
  });

  // Runs after each test – clean up the buffer
  afterEach(function () {
    // clear the internal data so that a stray reference does not affect later tests
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown needed
  });

  it('should return NaN when the buffer is empty', function () {
    // An empty buffer has no data; `last` calls charCodeAt(-1) → NaN
    assert.ok(Number.isNaN(buf.last()));
  });

  it('should return the correct byte code for a buffer created with a string', function () {
    buf = node_forge.util.createBuffer('ABC'); // internal data = "ABC"
    assert.strictEqual(buf.last(), 'C'.charCodeAt(0));
  });

  it('should return the correct byte after putByte', function () {
    buf.putByte(0x41); // 'A'
    assert.strictEqual(buf.last(), 0x41);
    buf.putByte(0x7F);
    assert.strictEqual(buf.last(), 0x7F);
  });

  it('should return the correct byte after putBytes', function () {
    buf.putBytes('hello'); // "hello"
    assert.strictEqual(buf.last(), 'o'.charCodeAt(0));
    buf.putBytes('\x00\xFF'); // add two more bytes
    assert.strictEqual(buf.last(), 0xFF);
  });

  it('should return the correct byte after putString (UTF‑8)', function () {
    // putString encodes the string as UTF‑8 bytes
    buf.putString('π'); // U+03C0 → 0xCF 0x80
    // last byte should be 0x80
    assert.strictEqual(buf.last(), 0x80);
  });

  it('should return the correct byte after putting integers', function () {
    // putInt16 adds two bytes, big‑endian
    buf.putInt16(0x1234);
    assert.strictEqual(buf.last(), 0x34);
    // putInt24 adds three bytes, big‑endian
    buf.putInt24(0x010203);
    assert.strictEqual(buf.last(), 0x03);
    // putInt32 adds four bytes, big‑endian
    buf.putInt32(0xAABBCCDD);
    assert.strictEqual(buf.last(), 0xDD);
  });

  it('should reflect changes after truncating the buffer', function () {
    buf.putBytes('12345');
    assert.strictEqual(buf.last(), '5'.charCodeAt(0));
    // remove the last two bytes
    buf.truncate(2);
    assert.strictEqual(buf.last(), '3'.charCodeAt(0));
  });

  it('should reflect changes after compacting the buffer', function () {
    // Fill then read some bytes so that `read` > 0
    buf.putBytes('abcdef');
    buf.getByte(); // advance read pointer by 1
    buf.getByte(); // advance read pointer by 1 again
    // compact should shift remaining data to the start
    buf.compact();
    // after compact, the last byte is still 'f'
    assert.strictEqual(buf.last(), 'f'.charCodeAt(0));
  });

    it('should return NaN after the buffer is cleared', function () {
        buf.putBytes('xyz');
        assert.strictEqual(buf.last(), 'z'.charCodeAt(0));
        buf.clear();
        assert.ok(Number.isNaN(buf.last()));
      });

    it('should not change the last byte when a non‑last byte is setAt', function () {
        buf.putBytes('abc');
        // Change the middle byte ('b' -> 0x7A)
        buf.setAt(1, 0x7A);
        assert.strictEqual(buf.last(), 'c'.charCodeAt(0));
      });

    it('should reflect changes when the last byte is setAt', function () {
        buf.putBytes('ab');
        // Overwrite the last byte ('b' -> 0x55)
        buf.setAt(1, 0x55);
        assert.strictEqual(buf.last(), 0x55);
      });
});
