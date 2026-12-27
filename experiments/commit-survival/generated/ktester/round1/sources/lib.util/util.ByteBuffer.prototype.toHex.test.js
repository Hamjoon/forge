const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.toHex', function () {
  // reference to the util namespace
  let util;

  // a fresh buffer for each test
  let buf;

  before(function () {
    // grab the util object once for the suite
    util = node_forge.util;
    // sanity‑check that the ByteBuffer constructor exists
    assert.ok(util.ByteBuffer, 'ByteBuffer constructor should be exported');
  });

  beforeEach(function () {
    // create a new, empty ByteBuffer before each test
    // ByteBuffer is an alias for ByteStringBuffer
    buf = new util.ByteBuffer();
  });

  afterEach(function () {
    // ensure the buffer is cleared after each test (good practice,
    // although the next beforeEach creates a new instance)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  after(function () {
    // nothing special to clean up for this suite
  });

  it('should return an empty string for an empty buffer', function () {
    assert.strictEqual(buf.toHex(), '');
  });

  it('should correctly hex‑encode a single byte less than 0x10 (leading zero)', function () {
    buf.putByte(0x0a); // 10 decimal
    assert.strictEqual(buf.toHex(), '0a');
  });

  it('should correctly hex‑encode a single byte greater than or equal to 0x10', function () {
    buf.putByte(0xAB);
    assert.strictEqual(buf.toHex(), 'ab');
  });

  it('should correctly hex‑encode multiple bytes added via putBytes', function () {
    // construct a binary string: 0x01 0x02 0x0A 0xFF
    const binary = String.fromCharCode(0x01, 0x02, 0x0a, 0xff);
    buf.putBytes(binary);
    assert.strictEqual(buf.toHex(), '01020aff');
  });

  it('should respect the read pointer – only remaining bytes are hex‑encoded', function () {
    // add three bytes: 0xAA 0xBB 0xCC
    buf.putBytes(String.fromCharCode(0xaa, 0xbb, 0xcc));
    // read the first byte; read pointer moves forward by one
    const first = buf.getByte();
    assert.strictEqual(first, 0xaa);
    // now toHex should only encode the remaining two bytes
    assert.strictEqual(buf.toHex(), 'bbcc');
  });

  it('should handle a mixture of putByte and putBytes correctly', function () {
    buf.putByte(0x12);
    buf.putByte(0x03);
    buf.putBytes(String.fromCharCode(0x00, 0xf5));
    assert.strictEqual(buf.toHex(), '120300f5');
  });

  it('should produce lowercase hex characters', function () {
    buf.putBytes(String.fromCharCode(0xDE, 0xAD, 0xBE, 0xEF));
    assert.strictEqual(buf.toHex(), 'deadbeef');
  });

    it('should correctly encode a large buffer (sequential bytes 0‑255)', function () {
        // Build a buffer containing bytes 0x00 … 0xFF
        const allBytes = new Uint8Array(256);
        for (let i = 0; i < 256; ++i) {
          allBytes[i] = i;
        }
        // Convert Uint8Array → binary string (forge's raw encoding)
        const binary = String.fromCharCode.apply(null, allBytes);
        buf.putBytes(binary);
        // Expected hex string: each byte represented as two hex digits
        const expected = Array.from(allBytes)
          .map(b => (b < 16 ? '0' : '') + b.toString(16))
          .join('');
        assert.strictEqual(buf.toHex(), expected);
      });
});
