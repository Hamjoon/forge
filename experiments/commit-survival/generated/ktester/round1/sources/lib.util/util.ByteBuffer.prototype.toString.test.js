const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.toString', function () {
  let buf;

  // Runs once before all tests in this suite
  before(function () {
    // No global setup required for this module
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clear the buffer (good practice, not strictly needed)
  afterEach(function () {
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
    buf = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required
  });

  it('should return an empty string for an empty buffer', function () {
    assert.strictEqual(buf.toString(), '');
  });

  it('should correctly decode a simple ASCII string', function () {
    const text = 'Hello, world!';
    // putString encodes the string as UTF‑8 bytes before storing them
    buf.putString(text);
    assert.strictEqual(buf.toString(), text);
  });

  it('should correctly decode a Unicode string (UTF‑8 multibyte characters)', function () {
    const unicode = '✓漢字 🌍';
    buf.putString(unicode);
    assert.strictEqual(buf.toString(), unicode);
  });

  it('should not modify the read pointer when called', function () {
    const sample = 'forge';
    buf.putString(sample);
    const initialRead = buf.read; // should be 0
    const result = buf.toString();
    assert.strictEqual(result, sample);
    // read pointer must remain unchanged
    assert.strictEqual(buf.read, initialRead);
  });

  it('should work after multiple putString calls (concatenated data)', function () {
    const part1 = 'Hello';
    const part2 = ' ';
    const part3 = 'world';
    const part4 = '!';
    buf.putString(part1);
    buf.putString(part2);
    buf.putString(part3);
    buf.putString(part4);
    assert.strictEqual(buf.toString(), part1 + part2 + part3 + part4);
  });

  it('should correctly handle binary data that is not valid UTF‑8 (returns decoded string with replacement characters)', function () {
    // Manually insert raw binary bytes that are not valid UTF‑8 sequences.
    // For example, 0xFF is invalid as a single byte in UTF‑8.
    buf.putByte(0xFF);
    buf.putByte(0x00);
    // Node‑forge's decodeUtf8 will replace invalid sequences with  (U+FFFD)
    const expected = '\uFFFD\u0000';
    assert.strictEqual(buf.toString(), expected);
  });

    it('should decode only the remaining bytes after a single getByte and not advance the read pointer further', function () {
        buf.putString('ABC');
        buf.getByte(); // advance read to 1
        const readBefore = buf.read;
        const result = buf.toString();
        assert.strictEqual(result, 'BC');
        // read pointer must stay unchanged
        assert.strictEqual(buf.read, readBefore);
      });

    it('should propagate a URIError when the buffer contains an invalid UTF‑8 continuation byte', function () {
        buf.putByte(0x80); // lone continuation byte
        assert.throws(
          () => buf.toString(),
          err => err instanceof URIError && /malformed/.test(err.message)
        );
      });

    it('should correctly decode a string containing a multi‑byte UTF‑8 character (Euro sign)', function () {
        const euroBuf = node_forge.util.createBuffer('Hello €', 'utf8');
        assert.strictEqual(euroBuf.toString(), 'Hello €');
      });

    it('should decode correctly when constructed from a Uint8Array containing UTF‑8 bytes', function () {
        // Encode the word "forge" as UTF‑8, then build a Uint8Array from the binary string
        const utf8 = node_forge.util.encodeUtf8('forge');
        const arr = new Uint8Array([...utf8].map(ch => ch.charCodeAt(0)));
        const uintBuf = new node_forge.util.ByteBuffer(arr);
        assert.strictEqual(uintBuf.toString(), 'forge');
      });

    it('should not advance the read pointer when toString is called after reading bytes', function () {
        buf.putString('ABC');
        buf.getByte(); // read = 1
        buf.getByte(); // read = 2
        const readBefore = buf.read;
        const result = buf.toString();
        assert.strictEqual(result, 'C');
        // read pointer must stay at 2
        assert.strictEqual(buf.read, readBefore);
        // subsequent getByte should still return the code for 'C'
        assert.strictEqual(buf.getByte(), 'C'.charCodeAt(0));
      });

    it('should return the same string when a buffer is copy‑constructed', function () {
        const original = node_forge.util.createBuffer('copy‑test', 'utf8');
        const copy = new node_forge.util.ByteBuffer(original);
        assert.strictEqual(copy.toString(), 'copy‑test');
      });

    it('should propagate a URIError when the buffer contains an invalid UTF‑8 start byte', function () {
        buf.putByte(0xC0); // invalid start byte without continuation
        assert.throws(
          () => buf.toString(),
          err => err instanceof URIError && /malformed/.test(err.message)
        );
      });
});
