const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.toString', function () {
  // No global setup needed for this suite
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should return an empty string for an empty buffer', function () {
    const buf = new node_forge.util.ByteBuffer(); // empty buffer
    const result = buf.toString();
    assert.strictEqual(result, '');
    // ensure the buffer is still empty
    assert.strictEqual(buf.length(), 0);
  });

  it('should correctly decode a simple ASCII string', function () {
    const original = 'Hello, Forge!';
    // create a buffer from a UTF‑8 string (raw binary encoding)
    const buf = node_forge.util.createBuffer(original, 'utf8');
    const decoded = buf.toString(); // uses the prototype method
    assert.strictEqual(decoded, original);
    // the buffer content must remain unchanged
    assert.strictEqual(buf.length(), original.length);
    assert.strictEqual(buf.bytes(), node_forge.util.encodeUtf8(original));
  });

  it('should correctly decode a multibyte UTF‑8 string', function () {
    const original = '✓ ✈ € 漢字'; // contains check mark, airplane, euro, and CJK chars
    const buf = node_forge.util.createBuffer(original, 'utf8');
    const decoded = buf.toString();
    assert.strictEqual(decoded, original);
    // verify that the internal binary representation matches the UTF‑8 encoding
    const expectedBinary = node_forge.util.encodeUtf8(original);
    assert.strictEqual(buf.bytes(), expectedBinary);
  });

  it('should not modify the read pointer after toString is called', function () {
    const text = 'buffer test';
    const buf = node_forge.util.createBuffer(text, 'utf8');
    // advance read pointer manually
    buf.getByte(); // read one byte
    const beforeRead = buf.read;
    const result = buf.toString();
    // toString decodes from the current read offset, so the first character is omitted
    assert.strictEqual(result, 'uffer test');
    // read pointer should be unchanged
    assert.strictEqual(buf.read, beforeRead);
  });

  it('ByteStringBuffer.toString – empty buffer (JSON case)', function () {
    // Calling toString on a newly‑created empty buffer should return an empty string.
    const buf = new node_forge.util.ByteBuffer();
    const result = buf.toString();
    assert.strictEqual(result, '');
  });

  it('ByteStringBuffer.toString – ASCII characters (JSON case)', function () {
    // A buffer filled with an ASCII string using putString should decode back to the same string.
    const expected = 'Hello, world!';
    const buf = new node_forge.util.ByteBuffer();
    buf.putString(expected); // putString encodes as UTF‑8 (ASCII fits)
    const result = buf.toString();
    assert.strictEqual(result, expected);
  });

  it('ByteStringBuffer.toString – multibyte UTF‑8 characters (JSON case)', function () {
    // putString encodes each character to UTF‑8 bytes; toString must correctly decode multibyte characters.
    const expected = 'éñçø';
    const buf = new node_forge.util.ByteBuffer();
    buf.putString(expected);
    const result = buf.toString();
    assert.strictEqual(result, expected);
  });

  it('ByteStringBuffer.toString – after partial read (JSON case)', function () {
    // After reading one byte from a buffer containing "world", toString should return the remaining unread bytes.
    const buf = node_forge.util.createBuffer('world', 'utf8');
    // read a single byte ('w')
    buf.getByte();
    const result = buf.toString();
    assert.strictEqual(result, 'orld');
    // ensure the read pointer was not moved by toString
    assert.strictEqual(buf.read, 1);
  });

  it('ByteStringBuffer.toString – invalid UTF‑8 sequence (JSON case)', function () {
    // A buffer containing a lone 0xFF byte is not valid UTF‑8; decodeUtf8 will throw a URIError, which toString should propagate.
    const buf = new node_forge.util.ByteBuffer();
    buf.putByte(0xFF); // invalid UTF‑8 start byte
    assert.throws(() => {
      buf.toString();
    }, URIError);
  });

  it('ByteStringBuffer.toString – constructed from Uint8Array (JSON case)', function () {
    // When the constructor receives a Uint8Array, it converts the bytes to a binary string; toString must decode those bytes back to the original ASCII string.
    const arr = new Uint8Array([72, 105]); // 'Hi'
    const buf = new node_forge.util.ByteBuffer(arr);
    const result = buf.toString();
    assert.strictEqual(result, 'Hi');
  });

  it('ByteStringBuffer.toString – copy constructor (JSON case)', function () {
    // Creating a new ByteStringBuffer from an existing buffer copies the internal data and read pointer; toString should produce the same string as the source buffer.
    const src = node_forge.util.createBuffer('copy', 'utf8');
    const copy = new node_forge.util.ByteBuffer(src);
    const result = copy.toString();
    assert.strictEqual(result, 'copy');
    // also verify that the original buffer is unchanged
    assert.strictEqual(src.toString(), 'copy');
  });
});
