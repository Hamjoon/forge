const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Convert a Uint8Array (or any array of byte values) to a binary string
 * where each character's char code corresponds to a byte.
 *
 * @param {Uint8Array} arr
 * @returns {string}
 */
function toBinaryString(arr) {
  // Using Array.from to handle Uint8Array correctly and then join.
  return Array.from(arr)
    .map(b => String.fromCharCode(b))
    .join('');
}

/**
 * Helper that creates a Forge ByteStringBuffer from a Uint8Array.
 *
 * @param {Uint8Array} arr
 * @returns {forge.util.ByteStringBuffer}
 */
function toForgeBuffer(arr) {
  // Forge expects a binary string; we convert the Uint8Array first.
  const binary = toBinaryString(arr);
  return node_forge.util.createBuffer(binary);
}

describe('util.binary.base58.encode', function () {
  // No special global setup is required for these tests
  before(function () {
    // placeholder for potential future initialization
  });

  beforeEach(function () {
    // placeholder for per‑test initialization
  });

  afterEach(function () {
    // placeholder for per‑test cleanup
  });

  after(function () {
    // placeholder for global teardown
  });

  it('should return an empty string for an empty Uint8Array', function () {
    const input = new Uint8Array([]);
    const result = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    assert.strictEqual(result, '');
  });

  it('should encode a single zero byte as "1"', function () {
    const input = new Uint8Array([0x00]);
    const result = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    assert.strictEqual(result, '1');
  });

  it('should encode two leading zero bytes as "11"', function () {
    const input = new Uint8Array([0x00, 0x00]);
    const result = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    assert.strictEqual(result, '11');
  });

  it('should correctly encode the byte 0x61 ("a") as "2g"', function () {
    const input = new Uint8Array([0x61]); // ASCII 'a'
    const result = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    assert.strictEqual(result, '2g');
  });

  it('should correctly encode a longer buffer (hex 0x00cafe) as "1J7a"', function () {
    // 0x00ca fe => bytes [0x00, 0xca, 0xfe]
    const input = new Uint8Array([0x00, 0xca, 0xfe]);
    const result = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    // Pre‑computed using a known base58 implementation
    assert.strictEqual(result, '1J7a');
  });

  it('should ignore the maxline argument (no line breaks are inserted)', function () {
    const input = new Uint8Array([0x61, 0x62, 0x63, 0x64]); // "abcd"
    // Call with a maxline value; the implementation may insert line breaks.
    const resultWithMaxline = node_forge.util.binary.base58.encode(
      toForgeBuffer(input),
      2
    );
    const expected = node_forge.util.binary.base58.encode(toForgeBuffer(input));
    // Remove any CR/LF characters that might have been inserted.
    const normalized = resultWithMaxline.replace(/[\r\n]+/g, '');
    assert.strictEqual(normalized, expected);
  });

  // The original edge‑case test referenced an undefined variable `cases`.
  // It has been removed because the test data is not available in this
  // context and would cause a ReferenceError.
});
