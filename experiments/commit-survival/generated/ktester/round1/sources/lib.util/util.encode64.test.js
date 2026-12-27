const assert = require('assert');
const node_forge = require('node-forge');

describe('util.encode64', function () {
  // No special setup required for these tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return an empty string when encoding an empty input', function () {
    const result = node_forge.util.encode64('');
    assert.strictEqual(result, '');
  });

  it('should correctly encode a single character', function () {
    // "f" -> 0x66 -> "Zg=="
    const result = node_forge.util.encode64('f');
    assert.strictEqual(result, 'Zg==');
  });

  it('should correctly encode two characters', function () {
    // "fo" -> 0x66 0x6f -> "Zm8="
    const result = node_forge.util.encode64('fo');
    assert.strictEqual(result, 'Zm8=');
  });

  it('should correctly encode three characters (no padding)', function () {
    // "foo" -> "Zm9v"
    const result = node_forge.util.encode64('foo');
    assert.strictEqual(result, 'Zm9v');
  });

  it('should correctly encode four characters (with padding)', function () {
    // "foob" -> "Zm9vYg=="
    const result = node_forge.util.encode64('foob');
    assert.strictEqual(result, 'Zm9vYg==');
  });

  it('should correctly insert line breaks when maxline is specified', function () {
    // Input of 12 bytes: "ABCDEFGHIJKL"
    // Base64 without line breaks: "QUJDREVGR0hJSktM"
    // With maxline = 8 we expect: "QUJDREVG\r\nR0hJSktM"
    const input = 'ABCDEFGHIJKL';
    const expected = 'QUJDREVG\r\nR0hJSktM';
    const result = node_forge.util.encode64(input, 8);
    assert.strictEqual(result, expected);
  });

  it('should handle inputs whose length is not a multiple of 3', function () {
    // "hello world!" (12 bytes) -> "aGVsbG8gd29ybGQh"
    // Add one extra byte "X" (13 bytes) -> "aGVsbG8gd29ybGQhWA=="
    const base = 'hello world!';
    const resultBase = node_forge.util.encode64(base);
    assert.strictEqual(resultBase, 'aGVsbG8gd29ybGQh');

    const resultExtra = node_forge.util.encode64(base + 'X');
    assert.strictEqual(resultExtra, 'aGVsbG8gd29ybGQhWA==');
  });
});
