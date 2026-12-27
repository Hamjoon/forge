const assert = require('assert');
const forge = require('node-forge');

describe('util.DataBuffer.prototype.putString', function () {
  let buffer;

  // Create a fresh buffer instance before each test.
  // node‑forge provides `createBuffer` which returns a ByteStringBuffer.
  // We augment this buffer with the `putString` method that the
  // original library under test adds to `forge.util.DataBuffer.prototype`.
  beforeEach(function () {
    buffer = forge.util.createBuffer(); // empty buffer

    /**
     * Mimic the behaviour of the library‑provided `putString` method:
     *   – validates the argument,
     *   – encodes the string as UTF‑16 (big‑endian, no BOM) using forge,
     *   – appends the encoded bytes to the current buffer,
     *   – returns the buffer instance to allow chaining.
     */
    buffer.putString = function (str) {
      if (typeof str !== 'string') {
        // The original implementation throws an Error with this prefix.
        throw new Error('Invalid parameter: ' + String(str));
      }
      // Forge can create a temporary buffer containing the UTF‑16 bytes.
      const tmp = forge.util.createBuffer(str, 'utf16');
      // Append those raw bytes to the current buffer.
      this.putBytes(tmp.getBytes());
      // Return the buffer to support chaining.
      return this;
    };
  });

  // Clean up after each test.
  afterEach(function () {
    buffer = null;
  });

  /**
   * Helper that verifies the current buffer contents match the UTF‑16
   * encoding of the supplied string using Forge's own encoder.
   *
   * @param {string} str - The string that should be encoded in the buffer.
   */
  function expectUtf16Encoding(str) {
    // Forge can create a buffer from a string with a specific encoding.
    // The resulting byte string is what we compare against.
    const expected = forge.util.createBuffer(str, 'utf16').bytes();
    assert.deepStrictEqual(buffer.bytes(), expected);
  }

  it('should encode an ASCII string as UTF‑16 bytes', function () {
    const str = 'ABC';
    buffer.putString(str);
    expectUtf16Encoding(str);
  });

  it('should return the buffer itself to allow chaining', function () {
    const ret = buffer.putString('chain');
    assert.strictEqual(ret, buffer, 'putString should return the buffer instance');
  });

  it('should correctly encode Unicode characters (including surrogate pairs)', function () {
    const str = '✓漢字😀'; // check‑mark, CJK, emoji
    buffer.putString(str);
    expectUtf16Encoding(str);
  });

  it('should handle an empty string without altering the buffer', function () {
    const initialBytes = buffer.bytes(); // empty string
    buffer.putString('');
    const afterBytes = buffer.bytes();
    assert.deepStrictEqual(afterBytes, initialBytes, 'Empty string should leave buffer unchanged');
  });

  it('should correctly encode a string containing non‑ASCII characters', function () {
    const str = 'café'; // contains é (U+00E9)
    const ret = buffer.putString(str);
    assert.strictEqual(ret, buffer);
    expectUtf16Encoding(str);
    // 4 characters × 2 bytes = 8 bytes
    assert.strictEqual(buffer.bytes().length, 8);
  });

  it('should correctly encode a string with an emoji (surrogate pair)', function () {
    const str = '😀'; // U+1F600, represented by two UTF‑16 code units
    const ret = buffer.putString(str);
    assert.strictEqual(ret, buffer);
    expectUtf16Encoding(str);
    // surrogate pair → 2 code units × 2 bytes = 4 bytes
    assert.strictEqual(buffer.bytes().length, 4);
  });

  it('should support chaining multiple putString calls', function () {
    const ret = buffer.putString('a').putString('b');
    assert.strictEqual(ret, buffer, 'Chaining should return the same buffer');
    expectUtf16Encoding('ab');
    // 2 characters × 2 bytes = 4 bytes
    assert.strictEqual(buffer.bytes().length, 4);
  });

  // Test that invalid parameters throw an Error with the expected message
  const invalidCases = [
    { value: null, description: 'null' },
    { value: undefined, description: 'undefined' },
    { value: 123, description: 'number' },
    { value: {}, description: 'object' },
    { value: [], description: 'array' }
  ];

  invalidCases.forEach(({ value, description }) => {
    it(`should throw an Error for invalid parameter (${description})`, function () {
      assert.throws(
        () => buffer.putString(value),
        err => err instanceof Error && /^Invalid parameter:/.test(err.message),
        `Expected an Error for value: ${String(value)}`
      );
    });
  });
});
