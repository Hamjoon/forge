const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putString', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh ByteBuffer instance
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clear the buffer (good practice)
  afterEach(function () {
    // getBytes() clears the buffer, so we use it only when we are done with the
    // instance. Here we simply discard any remaining data.
    buf.clear();
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should return the buffer itself for chaining', function () {
    const ret = buf.putString('test');
    assert.strictEqual(ret, buf, 'putString should return the same buffer instance');
  });

  it('should correctly encode an empty string', function () {
    buf.putString('');
    const bytes = buf.getBytes(); // binary string
    assert.strictEqual(bytes.length, 0, 'Empty string should result in zero bytes');
  });

  it('should correctly encode a plain ASCII string', function () {
    const str = 'Hello, Forge!';
    buf.putString(str);
    const raw = buf.getBytes(); // binary string
    const expected = node_forge.util.encodeUtf8(str);
    assert.strictEqual(raw, expected, 'ASCII string should be UTF‑8 encoded correctly');
  });

  it('should correctly encode a Unicode string with multibyte characters', function () {
    const str = '✓ à la mode 🌟';
    // Expected UTF‑8 binary string
    const expected = node_forge.util.encodeUtf8(str);
    buf.putString(str);
    const raw = buf.getBytes();
    assert.strictEqual(raw, expected, 'Unicode string should be UTF‑8 encoded correctly');
  });

  it('should append data when called multiple times', function () {
    const first = 'first';
    const second = 'second';
    buf.putString(first);
    buf.putString(second);
    const raw = buf.getBytes();
    const expected = node_forge.util.encodeUtf8(first + second);
    assert.strictEqual(raw, expected, 'Subsequent putString calls should append data');
  });

  it('should not modify previously written data when appending', function () {
    const part1 = 'ABC';
    const part2 = '123';
    buf.putString(part1);
    // Capture state after first write without clearing the buffer.
    const snapshot = buf.data; // internal buffer string (does not modify state)
    buf.putString(part2);
    const final = buf.getBytes(); // now we retrieve and clear the whole content
    const expected = node_forge.util.encodeUtf8(part1 + part2);
    assert.strictEqual(final, expected, 'Final buffer should contain concatenated UTF‑8 data');
    // Ensure the snapshot was exactly the UTF‑8 of part1
    assert.strictEqual(snapshot, node_forge.util.encodeUtf8(part1), 'Snapshot should match first part only');
  });

  it('should propagate an error when encoding an unmatched high surrogate', function () {
    // The string contains a lone high surrogate (U+D800) which is invalid UTF‑16.
    const malformed = '\uD800';
    // encodeUtf8 (used internally) throws a URIError for such input.
    assert.throws(
      () => { buf.putString(malformed); },
      // Accept either the specific URIError or a generic Error.
      err => err instanceof URIError || err instanceof Error,
      'putString should throw when given a malformed UTF‑16 surrogate pair'
    );
  });
});
