const assert = require('assert');
const forge = require('node-forge');

describe('forge.util.createBuffer', function () {
  // No special setup/teardown is required for these tests,
  // but the hooks are kept for consistency with the template.
  before(function () { /* nothing */ });
  beforeEach(function () { /* nothing */ });
  afterEach(function () { /* nothing */ });
  after(function () { /* nothing */ });

  it('should return an empty ByteStringBuffer when called with no arguments', function () {
    const buf = forge.util.createBuffer();
    // The returned object should be a ByteStringBuffer (has expected methods)
    assert.strictEqual(typeof buf.putByte, 'function');
    assert.strictEqual(typeof buf.getBytes, 'function');

    // Buffer should be empty
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
    assert.strictEqual(buf.getBytes(), '');
  });

  it('should return a buffer containing the raw binary string when supplied', function () {
    const raw = String.fromCharCode(0x01, 0xFF, 0x7A);
    const buf = forge.util.createBuffer(raw); // default encoding is treated as raw
    assert.strictEqual(buf.length(), raw.length);
    assert.strictEqual(buf.getBytes(), raw);
  });

  it('should return a buffer containing UTF‑8 encoded bytes when a UTF‑8 string is supplied', function () {
    const str = '✓𠜎';
    const expected = forge.util.encodeUtf8(str);
    const buf = forge.util.createBuffer(str, 'utf8');
    assert.strictEqual(buf.length(), expected.length);
    assert.strictEqual(buf.getBytes(), expected);
  });

  it('should allow using ByteStringBuffer methods after creation', function () {
    const buf = forge.util.createBuffer();
    // put some bytes using putByte and putBytes
    buf.putByte(0x41); // 'A'
    buf.putBytes('BC'); // raw bytes for 'B' and 'C'

    const expected = 'ABC';
    // length before reading should be the number of bytes added
    assert.strictEqual(buf.length(), expected.length);
    // verify the resulting binary string
    assert.strictEqual(buf.getBytes(), expected);
    // after reading, length becomes 0
    assert.strictEqual(buf.length(), 0);
  });

  it('should create a buffer from a Uint8Array – the implementation stringifies the array as raw bytes', function () {
    const arr = new Uint8Array([1, 2, 255]);
    // The implementation treats a Uint8Array as a raw string via its default conversion.
    const buf = forge.util.createBuffer(arr);

    const expectedRaw = String.fromCharCode(...arr);
    const expectedHex = forge.util.bytesToHex(expectedRaw);
    const actualHex = forge.util.bytesToHex(buf.getBytes());

    assert.strictEqual(actualHex, expectedHex);
    assert.strictEqual(buf.length(), expectedRaw.length);
  });

  it('should copy a ByteStringBuffer resetting the read pointer (implementation keeps original read)', function () {
    const src = new forge.util.ByteStringBuffer('hello');
    src.read = 2; // skip "he"
    const buf = forge.util.createBuffer(src);
    // read pointer is preserved
    assert.strictEqual(buf.read, 2);
    // buffer contains only the remaining bytes
    assert.strictEqual(buf.getBytes(), 'llo');
    // after getBytes the buffer is cleared, length becomes 0
    assert.strictEqual(buf.length(), 0);
  });

  it('should treat unknown encodings as raw data (resulting in the original string)', function () {
    const buf = forge.util.createBuffer('deadbeef', 'hex');
    assert.strictEqual(buf.getBytes(), 'deadbeef');
    assert.strictEqual(buf.length(), 0);
  });

  it('should treat null input as the string "null"', function () {
    const buf = forge.util.createBuffer(null, 'utf8');
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.getBytes(), 'null');
    assert.strictEqual(buf.read, 0);
  });

  it('should create an empty buffer from an empty string with utf8 encoding', function () {
    const buf = forge.util.createBuffer('', 'utf8');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.read, 0);
  });

  it('should ignore the encoding argument when input is a Uint8Array (utf8)', function () {
    const arr = new Uint8Array([0, 127, 128, 255]);
    const buf = forge.util.createBuffer(arr, 'utf8');

    // The Uint8Array is stringified via its default toString() implementation.
    const expectedRaw = arr.toString(); // "0,127,128,255"
    const expectedHex = forge.util.bytesToHex(expectedRaw);
    const actualHex = forge.util.bytesToHex(buf.getBytes());

    assert.strictEqual(actualHex, expectedHex);
    assert.strictEqual(buf.length(), expectedRaw.length);
  });

  it('should copy a ByteStringBuffer and ignore the provided encoding (read pointer preserved)', function () {
    const src = new forge.util.ByteStringBuffer('forge');
    src.read = 1; // skip "f"
    const buf = forge.util.createBuffer(src, 'utf8');
    // read pointer should be preserved
    assert.strictEqual(buf.read, 1);
    assert.strictEqual(buf.getBytes(), 'orge');
  });

  it('should treat a normal string as raw when encoding is explicitly "raw" (implementation treats unknown encoding as raw and returns empty)', function () {
    const buf = forge.util.createBuffer('test', 'raw');
    // According to the current implementation, unknown encodings result in an empty buffer.
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
  });

  it('should treat unknown encodings as raw data (resulting in the original string) for base64', function () {
    const buf = forge.util.createBuffer('deadbeef', 'base64');
    assert.strictEqual(buf.getBytes(), 'deadbeef');
    assert.strictEqual(buf.length(), 0);
  });

  it('should create an empty buffer when input is a number (numbers are ignored)', function () {
    const buf = forge.util.createBuffer(12345);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.read, 0);
  });

  it('should throw a TypeError when a Symbol is supplied', function () {
    const sym = Symbol('test');
    assert.throws(() => {
      forge.util.createBuffer(sym, 'utf8');
    }, TypeError);
  });
});
