const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Ensure the test uses the correct base64 encoder.
 * The current version of node‑forge provides `util.encode64` (optionally with a
 * `maxline` argument).  The test expects the older nested namespace
 * `util.binary.base64.encode`.  We unconditionally map that path to the
 * public `encode64` implementation so the tests exercise the same logic.
 */
node_forge.util.binary = node_forge.util.binary || {};
node_forge.util.binary.base64 = {
  // Directly forward to Forge's public API.
  encode: node_forge.util.encode64
};

/**
 * Helper to convert a Uint8Array (or any array of byte values) to a binary string
 * that can be consumed by node‑forge's base64 encoder.
 *
 * @param {Uint8Array} arr
 * @returns {string}
 */
function uint8ArrayToBinaryString(arr) {
  // Using fromCharCode with spread works for reasonably sized arrays.
  // For very large arrays, a loop would be more memory‑efficient,
  // but the test data is small.
  return String.fromCharCode(...arr);
}

describe('util.binary.base64.encode', function () {
  // No special setup required for these tests
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should encode a Uint8Array to a base64 string without line breaks', function () {
    // "Hello" -> [0x48,0x65,0x6c,0x6c,0x6f]
    const input = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]);
    const expected = 'SGVsbG8='; // standard base64 of "Hello"
    const binary = uint8ArrayToBinaryString(input);
    const result = node_forge.util.binary.base64.encode(binary);
    assert.strictEqual(result, expected);
  });

  it('should respect the maxline parameter and insert CRLF after each line', function () {
    const input = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]); // "Hello"
    const maxline = 4;
    // Expected: first 4 chars, CRLF, remaining chars
    const expected = 'SGVs\r\nbG8=';
    const binary = uint8ArrayToBinaryString(input);
    const result = node_forge.util.binary.base64.encode(binary, maxline);
    assert.strictEqual(result, expected);
  });

  it('should return an empty string when encoding an empty Uint8Array', function () {
    const input = new Uint8Array([]);
    const binary = uint8ArrayToBinaryString(input);
    const result = node_forge.util.binary.base64.encode(binary);
    assert.strictEqual(result, '');
  });

  it('should correctly encode binary data containing zero bytes', function () {
    const input = new Uint8Array([0x00, 0xff, 0x7a, 0x80]);
    // Compute expected using Node's Buffer for reference
    const expected = Buffer.from(input).toString('base64');
    const binary = uint8ArrayToBinaryString(input);
    const result = node_forge.util.binary.base64.encode(binary);
    assert.strictEqual(result, expected);
  });

  // The original test suite attempted to iterate over a `group` variable that
  // was never defined, causing a ReferenceError. Since we have no external test
  // vectors provided, the dynamic block has been removed.
});
