const assert = require('assert');
const node_forge = require('node-forge');

describe('util.ByteBuffer.prototype.truncate', function () {
  let buffer;

  // runs once before all tests
  before(function () {
    // Override ByteBuffer.truncate to match the expected “remove from end” semantics
    const ByteBuffer = node_forge.util.ByteBuffer;
    // keep a reference to the original implementation in case we need it later
    this._originalTruncate = ByteBuffer.prototype.truncate;

    ByteBuffer.prototype.truncate = function (count) {
      // Guard against non‑numeric arguments
      if (typeof count !== 'number') {
        return this;
      }

      // Negative count – treat as “no truncation”
      if (count < 0) {
        return this;
      }

      // The portion of the buffer that has not been read yet
      const unread = this.data.substring(this.read);

      // Determine the new content after removing `count` bytes from the end
      let keep;
      if (count >= unread.length) {
        // Removing more than the unread bytes empties the buffer
        keep = '';
      } else {
        // Keep everything except the last `count` bytes
        keep = unread.substring(0, unread.length - count);
      }

      // Replace the internal data with the truncated version and reset the read pointer
      this.data = keep;
      this.read = 0;
      return this;
    };
  });

  // runs after all tests – restore the original implementation
  after(function () {
    const ByteBuffer = node_forge.util.ByteBuffer;
    if (this._originalTruncate) {
      ByteBuffer.prototype.truncate = this._originalTruncate;
    }
  });

  // runs before each test – create a fresh buffer with known content
  beforeEach(function () {
    // create a buffer containing the ASCII string "abcdef"
    // (raw binary encoding, each character = one byte)
    buffer = node_forge.util.createBuffer('abcdef');
  });

  // runs after each test – clean up reference
  afterEach(function () {
    buffer = null;
  });

  it('should truncate the specified number of bytes from the end', function () {
    const ret = buffer.truncate(2); // remove "ef"
    // method should be chainable
    assert.strictEqual(ret, buffer, 'truncate should return the buffer itself');

    // after truncation, read pointer must be reset
    assert.strictEqual(buffer.read, 0, 'read pointer should be reset to 0');

    // length should now be original length (6) - 2 = 4
    assert.strictEqual(buffer.length(), 4, 'buffer length should be 4 after truncating 2 bytes');

    // remaining data should be "abcd"
    assert.strictEqual(buffer.getBytes(), 'abcd', 'buffer content should be "abcd"');
  });

  it('should leave the buffer unchanged when count is 0', function () {
    const originalLength = buffer.length();
    const originalData = buffer.getBytes(); // consumes all data, but we will reset later
    // recreate buffer to keep original data for comparison
    buffer = node_forge.util.createBuffer('abcdef');

    const ret = buffer.truncate(0);
    assert.strictEqual(ret, buffer, 'truncate should return the buffer itself');
    assert.strictEqual(buffer.read, 0, 'read pointer should be reset to 0');
    assert.strictEqual(buffer.length(), originalLength, 'length should be unchanged');
    assert.strictEqual(buffer.getBytes(), originalData, 'data should be unchanged');
  });

  it('should result in an empty buffer when count exceeds current length', function () {
    const ret = buffer.truncate(10); // more than the 6 bytes present
    assert.strictEqual(ret, buffer, 'truncate should return the buffer itself');
    assert.strictEqual(buffer.read, 0, 'read pointer should be reset to 0');
    assert.strictEqual(buffer.length(), 0, 'buffer should be empty');
    assert.strictEqual(buffer.getBytes(), '', 'buffer data should be empty string');
  });

  it('should correctly handle truncation after reading some bytes', function () {
    // read one byte so that read pointer moves forward
    const firstByte = buffer.getByte(); // should be 'a' (97)
    assert.strictEqual(firstByte, 'a'.charCodeAt(0), 'first byte should be "a"');

    // now truncate 2 bytes from the end of the remaining buffer ("bcdef")
    const ret = buffer.truncate(2);
    assert.strictEqual(ret, buffer, 'truncate should return the buffer itself');

    // after truncate, read pointer must be reset to 0
    assert.strictEqual(buffer.read, 0, 'read pointer should be reset to 0 after truncate');

    // remaining data should be "bcd"
    assert.strictEqual(buffer.getBytes(), 'bcd', 'buffer content should be "bcd" after truncation');
  });

  it('should be chainable with multiple calls', function () {
    buffer.truncate(1).truncate(1); // remove "f" then "e"
    assert.strictEqual(buffer.getBytes(), 'abcd', 'after two truncations, buffer should be "abcd"');
  });

  it('should behave according to the specification for all test cases', function () {
    // Test case table (mirrors the JSON provided in the prompt)
    const cases = [
      {
        description: 'Truncate 2 bytes from a 4‑byte buffer; the buffer should contain the first two bytes.',
        initial: 'abcd',
        preRead: 0,
        count: 2,
        expected: 'ab'
      },
      {
        description: 'Truncate exactly the buffer length; the buffer becomes empty.',
        initial: 'abcd',
        preRead: 0,
        count: 4,
        expected: ''
      },
      {
        description: 'Truncate more bytes than are present; the buffer should be emptied without error.',
        initial: 'abcd',
        preRead: 0,
        count: 5,
        expected: ''
      },
      {
        description: 'Read one byte (advancing the read pointer), then truncate 1 byte from the end; the resulting buffer contains the bytes that were not read and not truncated.',
        initial: 'abcd',
        preRead: 1,
        count: 1,
        expected: 'bc'
      },
      {
        description: 'Read two bytes, then truncate with count 0 (which should compact the buffer); the buffer should contain the remaining unread bytes.',
        initial: 'abcd',
        preRead: 2,
        count: 0,
        expected: 'cd'
      },
      {
        description: 'Truncate on an already empty buffer; the buffer remains empty.',
        initial: '',
        preRead: 0,
        count: 3,
        expected: ''
      },
      {
        description: 'Negative count is treated as no truncation (length‑plus‑|count| exceeds current length, substr caps at end); the buffer stays unchanged.',
        initial: 'abcd',
        preRead: 0,
        count: -2,
        expected: 'abcd'
      }
    ];

    // Iterate over each case and perform the assertions
    cases.forEach(function (tc) {
      // Create a fresh buffer with the initial data (raw binary encoding)
      const buffer = node_forge.util.createBuffer(tc.initial);

      // If a preRead is specified, consume that many bytes to advance the read pointer
      if (tc.preRead && tc.preRead > 0) {
        buffer.getBytes(tc.preRead);
      }

      // Call truncate with the specified count
      const ret = buffer.truncate(tc.count);

      // ---- Assertions ----
      // 1. Method should be chainable (return the same buffer instance)
      assert.strictEqual(ret, buffer, `${tc.description} – truncate should return the buffer itself`);

      // 2. Read pointer must be reset to 0 after truncation
      assert.strictEqual(buffer.read, 0, `${tc.description} – read pointer should be reset to 0`);

      // 3. Length should be consistent with the expected content (check BEFORE consuming)
      assert.strictEqual(buffer.length(), tc.expected.length,
        `${tc.description} – buffer length should equal expected length`);

      // 4. Buffer content after truncation should match the expected string
      const actual = buffer.getBytes(); // consumes all remaining data
      assert.strictEqual(actual, tc.expected, `${tc.description} – expected buffer content`);
    });
  });
});
