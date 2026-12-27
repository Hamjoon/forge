const assert = require('assert');
const node_forge = require('node-forge');

describe('util.encode64', function () {
  // No special setup/teardown needed for these pure functions,
  // but the hooks are kept for consistency with the template.
  before(function () {
    // runs once before the first test in this block
  });

  beforeEach(function () {
    // runs before each test in this block
  });

  afterEach(function () {
    // runs after each test in this block
  });

  after(function () {
    // runs once after the last test in this block
  });

  it('should encode a simple ASCII string correctly', function () {
    const input = 'any carnal pleasure.';
    const expected = 'YW55IGNhcm5hbCBwbGVhc3VyZS4=';
    const result = node_forge.util.encode64(input);
    assert.strictEqual(result, expected);
  });

  it('should encode the string "Man" to "TWFu"', function () {
    const result = node_forge.util.encode64('Man');
    assert.strictEqual(result, 'TWFu');
  });

  it('should return an empty string when given an empty string', function () {
    const result = node_forge.util.encode64('');
    assert.strictEqual(result, '');
  });

  it('should insert line breaks when maxline is specified', function () {
    // Create a long string (multiple of 3 bytes) to ensure predictable line breaks.
    const repeat = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const input = repeat.repeat(4); // 64 * 4 = 256 characters
    const maxline = 64; // force a line break every 64 characters

    const result = node_forge.util.encode64(input, maxline);
    // The result should contain CRLF (`\r\n`) after every 64 characters,
    // except possibly the final chunk.
    const lines = result.split('\r\n');
    // All lines except possibly the last should be exactly 64 characters long.
    for (let i = 0; i < lines.length - 1; ++i) {
      assert.strictEqual(lines[i].length, maxline);
    }
    // Re‑encode without maxline and compare after removing line breaks.
    const expected = node_forge.util.encode64(input);
    const recombined = lines.join('');
    assert.strictEqual(recombined, expected);
  });

  it('should throw when input is not a string (e.g., undefined)', function () {
    assert.throws(() => {
      // Passing undefined will cause `input.length` to be accessed and throw.
      node_forge.util.encode64(undefined);
    }, TypeError);
  });
});
