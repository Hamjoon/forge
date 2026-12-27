const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putString', function () {
  // the util namespace from the package
  let util;

  before(function () {
    // expose util for convenience
    util = node_forge.util;
  });

  beforeEach(function () {
    // nothing to set up before each test
  });

  afterEach(function () {
    // nothing to clean up after each test
  });

  after(function () {
    // nothing to clean up after the suite
  });

  it('should be a function on the prototype', function () {
    assert.strictEqual(
      typeof util.ByteStringBuffer.prototype.putString,
      'function',
      'putString should be defined as a prototype method'
    );
  });

  it('should UTF‑8 encode a plain ASCII string', function () {
    const buf = new util.ByteBuffer();
    const input = 'Hello, world!';
    const ret = buf.putString(input);

    // method should be chainable
    assert.strictEqual(ret, buf, 'putString should return the buffer (chainable)');

    // internal binary representation should match encodeUtf8
    const expectedBinary = util.encodeUtf8(input);
    assert.strictEqual(buf.bytes(), expectedBinary, 'binary data should equal UTF‑8 encoding');

    // toString should decode back to the original string
    assert.strictEqual(buf.toString(), input, 'decoded string should equal original');
  });

  it('should correctly encode multibyte UTF‑8 characters', function () {
    const buf = new util.ByteBuffer();
    const input = '✓ é 🚀';
    buf.putString(input);

    // verify binary data against util.encodeUtf8
    const expectedBinary = util.encodeUtf8(input);
    assert.strictEqual(buf.bytes(), expectedBinary, 'binary data should match UTF‑8 encoding of multibyte string');

    // round‑trip via toString
    assert.strictEqual(buf.toString(), input, 'decoded string should equal original multibyte string');
  });

  it('should append when called multiple times', function () {
    const buf = new util.ByteBuffer();
    const part1 = 'Hello';
    const part2 = ' ';
    const part3 = 'World';
    buf.putString(part1).putString(part2).putString(part3);

    const combined = part1 + part2 + part3;
    assert.strictEqual(buf.toString(), combined, 'buffer should contain concatenated string');
    assert.strictEqual(buf.bytes(), util.encodeUtf8(combined), 'binary data should be concatenated UTF‑8');
  });

  it('should work when the buffer is created with initial data', function () {
    // initialise buffer with some raw bytes (binary string)
    const init = util.encodeUtf8('Init: ');
    const buf = new util.ByteBuffer(init);
    const extra = 'payload';
    buf.putString(extra);

    const expected = 'Init: ' + extra;
    assert.strictEqual(buf.toString(), expected, 'buffer should contain initial data plus appended string');
    assert.strictEqual(buf.bytes(), util.encodeUtf8(expected), 'binary data should reflect both parts');
  });

  it('should handle empty string without altering the buffer', function () {
    const buf = new util.ByteBuffer();
    buf.putString('first');
    const before = buf.bytes();
    buf.putString('');
    const after = buf.bytes();

    assert.strictEqual(before, after, 'empty string should not change the buffer content');
    assert.strictEqual(buf.toString(), 'first', 'decoded string should remain unchanged');
  });
});
