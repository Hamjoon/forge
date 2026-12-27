const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.putBytes', function () {
  let buf;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create a fresh buffer
  beforeEach(function () {
    // util.ByteBuffer is an alias for ByteStringBuffer
    buf = new node_forge.util.ByteBuffer();
  });

  // Runs after each test – clean up reference
  afterEach(function () {
    buf = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should append a binary string to an empty buffer', function () {
    const result = buf.putBytes('ABC');
    // putBytes should be chainable
    assert.strictEqual(result, buf);
    // getBytes should return the concatenated data
    assert.strictEqual(buf.getBytes(), 'ABC');
  });

  it('should correctly concatenate multiple putBytes calls', function () {
    buf.putBytes('A');
    buf.putBytes('BC');
    buf.putBytes('DEF');
    assert.strictEqual(buf.getBytes(), 'ABCDEF');
  });

  it('should leave the buffer unchanged when given an empty string', function () {
    buf.putBytes('Hello');
    const beforeLength = buf.length();
    buf.putBytes('');
    assert.strictEqual(buf.length(), beforeLength);
    assert.strictEqual(buf.getBytes(), 'Hello');
  });

  it('should correctly report length after putBytes', function () {
    assert.strictEqual(buf.length(), 0);
    buf.putBytes('forge');
    assert.strictEqual(buf.length(), 5);
    buf.putBytes('123');
    assert.strictEqual(buf.length(), 8);
  });

  it('should handle binary data with byte values > 127', function () {
    // Create a binary string containing bytes 0x00, 0x7F, 0x80, 0xFF
    const binary = String.fromCharCode(0x00) +
                   String.fromCharCode(0x7F) +
                   String.fromCharCode(0x80) +
                   String.fromCharCode(0xFF);
    buf.putBytes(binary);
    const out = buf.getBytes();
    // Verify each byte code matches the original
    assert.strictEqual(out.charCodeAt(0), 0x00);
    assert.strictEqual(out.charCodeAt(1), 0x7F);
    assert.strictEqual(out.charCodeAt(2), 0x80);
    assert.strictEqual(out.charCodeAt(3), 0xFF);
    // Ensure the whole string matches
    assert.strictEqual(out, binary);
  });
});
