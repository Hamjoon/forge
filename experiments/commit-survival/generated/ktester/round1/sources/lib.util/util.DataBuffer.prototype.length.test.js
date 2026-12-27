const assert = require('assert');
const forge = require('node-forge');

// The correct buffer class from node‑forge
const BufferClass = forge.util.ByteStringBuffer;

/**
 * Helper to convert a Uint8Array (or any array of byte values) into a binary
 * string that `ByteStringBuffer` understands.
 */
function uint8ArrayToBinary(arr) {
  // Using fromCharCode is safe because each element is in 0‑255.
  return String.fromCharCode.apply(null, Array.from(arr));
}

/**
 * Helper to create a binary string from an ArrayBuffer.
 */
function arrayBufferToBinary(ab) {
  return uint8ArrayToBinary(new Uint8Array(ab));
}

describe('util.ByteStringBuffer.prototype.length', function () {
  let buf;

  before(function () {
    // No global setup required
  });

  beforeEach(function () {
    buf = new BufferClass();
  });

  afterEach(function () {
    buf = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should return 0 for a newly created empty buffer', function () {
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should return the correct length when initialized with a binary string', function () {
    const str = 'abcd'; // 4 bytes
    const b = new BufferClass(str);
    assert.strictEqual(b.length(), str.length);
    assert.strictEqual(b.isEmpty(), false);
  });

  it('should correctly update length after reading bytes', function () {
    const data = 'hello'; // 5 bytes
    const b = new BufferClass(data);
    // read two bytes
    b.getByte(); // 'h'
    b.getByte(); // 'e'
    assert.strictEqual(b.length(), 3); // remaining: 'llo'
  });

  it('should correctly update length after putting more bytes', function () {
    const b = new BufferClass('123'); // length 3
    b.putByte(0x41); // add 'A'
    assert.strictEqual(b.length(), 4);
    // read one byte
    b.getByte();
    assert.strictEqual(b.length(), 3);
    // add a Uint8Array of 2 bytes
    const extra = new Uint8Array([0x42, 0x43]); // 'BC'
    b.putBytes(uint8ArrayToBinary(extra));
    assert.strictEqual(b.length(), 5);
  });

  it('should handle Uint8Array input correctly', function () {
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const b = new BufferClass(uint8ArrayToBinary(arr));
    assert.strictEqual(b.length(), arr.length);
    // consume two bytes
    b.getByte();
    b.getByte();
    assert.strictEqual(b.length(), 2);
  });

  it('should reflect length after truncating the buffer', function () {
    const b = new BufferClass('1234567'); // length 7
    b.truncate(3); // remove last 3 bytes
    assert.strictEqual(b.length(), 4);
  });

  it('DataBuffer.length – default empty buffer', function () {
    const buf = new BufferClass();
    assert.strictEqual(buf.length(), 0, 'length should be 0 for a brand‑new buffer');
    assert.strictEqual(buf.isEmpty(), true, 'isEmpty should be true for a brand‑new buffer');
  });

  it('DataBuffer.length – after puts', function () {
    const buf = new BufferClass();
    buf.putByte(0x41);
    buf.putByte(0x41);
    assert.strictEqual(buf.length(), 2, 'length should reflect two bytes written');
  });

  it('DataBuffer.length – after get', function () {
    const buf = new BufferClass();
    buf.putByte(0x41);
    buf.putByte(0x41);
    buf.getByte(); // consume one byte
    assert.strictEqual(buf.length(), 1, 'length should be write‑read = 2‑1 = 1');
  });

  it('DataBuffer.length – after clear', function () {
    const buf = new BufferClass();
    buf.putByte(0x41);
    buf.putByte(0x41);
    buf.putByte(0x41);
    buf.clear();
    assert.strictEqual(buf.length(), 0, 'clear() resets read and write pointers');
  });

  it('DataBuffer.length – using constructor options (readOffset/writeOffset)', function () {
    // ByteStringBuffer does not accept read/write offsets via the constructor.
    // Instead we set the internal offsets directly.
    const buf = new BufferClass();
    buf.read = 5;
    buf.write = 8;
    assert.strictEqual(buf.length(), 3, 'length = write(8) - read(5) = 3');
  });

  it('DataBuffer.length – ArrayBuffer backing', function () {
    const ab = new ArrayBuffer(4);
    const view = new Uint8Array(ab);
    view[0] = 0x00; view[1] = 0x01; view[2] = 0x02; view[3] = 0x03;
    const buf = new BufferClass(arrayBufferToBinary(ab));
    assert.strictEqual(buf.length(), 4, 'ArrayBuffer of 4 bytes should yield length 4');
  });

  it('DataBuffer.length – after truncate', function () {
    const buf = new BufferClass();
    for (let i = 0; i < 10; ++i) {
      buf.putByte(i);
    }
    buf.truncate(7); // remove 7 bytes from the end
    assert.strictEqual(buf.length(), 3, 'length should be 10‑7 = 3 after truncate');
  });

  it('DataBuffer.length – after compact (no change in length)', function () {
    const buf = new BufferClass();
    // write five bytes
    for (let i = 0; i < 5; ++i) {
      buf.putByte(i);
    }
    // consume two bytes
    buf.getByte();
    buf.getByte();
    // compact should not affect write‑read
    buf.compact();
    assert.strictEqual(buf.length(), 3, 'compact must keep length = write‑read = 3');
  });

  it('DataBuffer.length – after putBytes (binary string)', function () {
    const buf = new BufferClass();
    buf.putBytes('hello');
    assert.strictEqual(buf.length(), 5, 'binary string "hello" has 5 bytes');
  });

  it('DataBuffer.length – after putBytes (Uint8Array)', function () {
    const buf = new BufferClass();
    const arr = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    buf.putBytes(uint8ArrayToBinary(arr));
    assert.strictEqual(buf.length(), 4, 'Uint8Array of 4 bytes should yield length 4');
  });

  it('DataBuffer.length – after putBytes (hex encoding, odd length)', function () {
    const buf = new BufferClass();
    // hexToBytes pads an odd‑length string on the left with a zero.
    // 'abc' → 0x0a 0xbc → 2 bytes.
    const decoded = forge.util.hexToBytes('abc');
    buf.putBytes(decoded);
    assert.strictEqual(buf.length(), 2, 'hex "abc" decodes to 2 bytes (odd length is left‑padded)');
  });

  it('DataBuffer.length – after putBytes (base64 encoding)', function () {
    const buf = new BufferClass();
    const decoded = forge.util.decode64('YWJjZGVm'); // "abcdef"
    buf.putBytes(decoded);
    assert.strictEqual(buf.length(), 6, 'base64 "YWJjZGVm" decodes to 6 bytes');
  });

  it('DataBuffer.length – after putBytes (utf8 encoding with multibyte character)', function () {
    const buf = new BufferClass();
    // Encode UTF‑8 manually; `encodeUtf8` returns a binary string.
    const utf8 = forge.util.encodeUtf8('é'); // 2 bytes
    buf.putBytes(utf8);
    assert.strictEqual(buf.length(), 2, 'UTF‑8 "é" occupies 2 bytes');
  });

  it('DataBuffer.length – after putBytes (utf16 encoding)', function () {
    const buf = new BufferClass();
    // Manually create a UTF‑16BE binary string for "AB"
    const utf16 = String.fromCharCode(0x00, 0x41, 0x00, 0x42); // 4 bytes
    buf.putBytes(utf16);
    assert.strictEqual(buf.length(), 4, 'UTF‑16 "AB" occupies 4 bytes');
  });

  it('DataBuffer.length – after putInt (16‑bit)', function () {
    const buf = new BufferClass();
    buf.putInt(0x1234, 16);
    assert.strictEqual(buf.length(), 2, 'putInt with 16 bits writes 2 bytes');
  });

  it('DataBuffer.length – after putSignedInt (negative 8‑bit)', function () {
    const buf = new BufferClass();
    buf.putSignedInt(-5, 8);
    assert.strictEqual(buf.length(), 1, 'negative 8‑bit signed int occupies 1 byte');
  });

  it('DataBuffer.length – after getBytes(count) partial read', function () {
    const buf = new BufferClass();
    buf.putBytes('abcdefg'); // 7 bytes
    buf.getBytes(4); // consume 4 bytes
    assert.strictEqual(buf.length(), 3, 'remaining length should be 7‑4 = 3');
  });

  it('DataBuffer.length – after getBytes() full read', function () {
    const buf = new BufferClass();
    buf.putBytes('xyz'); // 3 bytes
    buf.getBytes(); // consume all
    assert.strictEqual(buf.length(), 0, 'full read should reset length to 0');
  });

  it('DataBuffer.length – after truncate beyond current length', function () {
    const buf = new BufferClass();
    buf.putByte(0x01);
    buf.putByte(0x02);
    buf.putByte(0x03);
    buf.truncate(5); // request to remove more than present
    assert.strictEqual(buf.length(), 0, 'truncate beyond length should result in 0');
  });

  it('DataBuffer.length – constructor with readOffset > writeOffset (negative length)', function () {
    // Set offsets manually to create a negative length scenario.
    const buf = new BufferClass();
    buf.read = 10;
    buf.write = 8;
    assert.strictEqual(buf.length(), -2, 'length can be negative when read > write');
  });

  it('DataBuffer.length – after multiple putByte and compact (length unchanged)', function () {
    const buf = new BufferClass();
    // write four bytes
    for (let i = 0; i < 4; ++i) {
      buf.putByte(i);
    }
    // read two bytes
    buf.getByte();
    buf.getByte();
    // compact (should not affect length)
    buf.compact();
    // write one more byte
    buf.putByte(0xFF);
    assert.strictEqual(buf.length(), 3, 'final length = write(5) - read(2) = 3');
  });

  it('DataBuffer.length – after clear then putByte', function () {
    const buf = new BufferClass();
    buf.putByte(0x41);
    buf.putByte(0x42);
    buf.clear();
    buf.putByte(0x43);
    assert.strictEqual(buf.length(), 1, 'after clear, length should reflect new write only');
  });
});
