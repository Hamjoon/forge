const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create a ByteBuffer from a string (used in several tests)
function makeBuffer(str) {
  return new node_forge.util.ByteBuffer(str);
}

// Helper to create a binary‑encoded string from an array of byte values
function bytesToBinary(arr) {
  return String.fromCharCode.apply(null, arr);
}

describe('util.ByteBuffer.prototype.getBytes', function () {
  // a buffer instance that will be recreated before each test
  let buffer;

  before(function () {
    // No global setup required for this suite
  });

  beforeEach(function () {
    // Initialise a fresh buffer with known data for every test
    // Using a simple ASCII string for readability
    buffer = new node_forge.util.ByteBuffer('abcdef');
  });

  afterEach(function () {
    // Ensure the buffer is cleared after each test to avoid cross‑test leakage
    if (buffer && typeof buffer.clear === 'function') {
      buffer.clear();
    }
    buffer = null;
  });

  after(function () {
    // No global teardown required
  });

  it('should return all bytes when called with no argument and clear the buffer', function () {
    const all = buffer.getBytes(); // no count
    assert.strictEqual(all, 'abcdef', 'should return the whole content');
    // After reading all, the buffer must be empty
    assert.strictEqual(buffer.isEmpty(), true, 'buffer should be empty after full read');
    assert.strictEqual(buffer.length(), 0, 'length should be zero after full read');
    // Subsequent reads should return an empty string
    assert.strictEqual(buffer.getBytes(), '', 'subsequent getBytes should return empty string');
  });

  it('should return an empty string when count is 0 and leave the buffer untouched', function () {
    const empty = buffer.getBytes(0);
    assert.strictEqual(empty, '', 'count 0 should yield empty string');
    // Buffer must retain its original data
    assert.strictEqual(buffer.isEmpty(), false, 'buffer should not be empty');
    assert.strictEqual(buffer.length(), 6, 'length should remain unchanged');
    // Subsequent full read should still return the original data
    assert.strictEqual(buffer.getBytes(), 'abcdef');
  });

  it('should return the requested number of bytes and advance the read pointer', function () {
    const part = buffer.getBytes(3);
    assert.strictEqual(part, 'abc', 'should return first three bytes');
    // Remaining length should be original length minus 3
    assert.strictEqual(buffer.length(), 3, 'read pointer should have advanced');
    // The remaining bytes should be accessible via bytes()
    assert.strictEqual(buffer.bytes(), 'def');
    // Now read the rest without specifying count
    const rest = buffer.getBytes();
    assert.strictEqual(rest, 'def', 'should return remaining bytes');
    // Buffer should be empty after the second read
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should clamp count to the available bytes when count exceeds length', function () {
    const tooMuch = buffer.getBytes(10); // request more than available
    assert.strictEqual(tooMuch, 'abcdef', 'should return only the available bytes');
    // Buffer is now exhausted but not yet cleared
    assert.strictEqual(buffer.length(), 0);
    // A subsequent call without count should return empty string and clear the buffer
    assert.strictEqual(buffer.getBytes(), '');
    assert.strictEqual(buffer.isEmpty(), true);
  });

  it('should handle binary data (non‑ASCII bytes) correctly', function () {
    // Create a binary string containing 0x00, 0xFF, 0x10
    const binaryData = bytesToBinary([0x00, 0xFF, 0x10]);
    const binBuffer = new node_forge.util.ByteBuffer(binaryData);
    const result = binBuffer.getBytes(2);
    // Verify the first two bytes are preserved
    assert.strictEqual(result.charCodeAt(0), 0x00);
    assert.strictEqual(result.charCodeAt(1), 0xFF);
    // The third byte should remain in the buffer
    assert.strictEqual(binBuffer.length(), 1);
    assert.strictEqual(binBuffer.getByte(), 0x10);
  });

  it('getBytes_noCount_fullRead – returns all bytes and clears the buffer', function () {
    const cases = [
      { count: undefined, description: 'undefined count' },
      { count: null, description: 'null count' }
    ];

    cases.forEach(({ count, description }) => {
      const buffer = makeBuffer('abcd');
      const result = buffer.getBytes(count);
      // Expected full content
      assert.strictEqual(result, 'abcd', `${description}: should return full data`);
      // Buffer must be empty and length zero after full read
      assert.strictEqual(buffer.isEmpty(), true, `${description}: buffer should be empty`);
      assert.strictEqual(buffer.length(), 0, `${description}: length should be 0`);
      // Subsequent reads return empty string
      assert.strictEqual(buffer.getBytes(), '', `${description}: subsequent getBytes should be empty`);
    });
  });

  it('getBytes_noCount_partialRead – returns remaining bytes after a pre‑read', function () {
    const buffer = makeBuffer('abcd');
    // Pre‑read two bytes to move the read pointer to 2
    buffer.getBytes(2); // discard 'ab'
    const result = buffer.getBytes(); // no count
    assert.strictEqual(result, 'cd', 'should return the remaining bytes');
    // Buffer should now be cleared
    assert.strictEqual(buffer.isEmpty(), true, 'buffer should be empty after reading remaining bytes');
  });

  it('getBytes_countZero – count 0 returns empty string and does not modify the buffer', function () {
    const buffer = makeBuffer('abcd');
    const result = buffer.getBytes(0);
    assert.strictEqual(result, '', 'count 0 should yield empty string');
    // Buffer must remain untouched
    assert.strictEqual(buffer.isEmpty(), false, 'buffer should not be empty');
    assert.strictEqual(buffer.length(), 4, 'length should remain unchanged');
    // Full read afterwards should still return the original data
    assert.strictEqual(buffer.getBytes(), 'abcd', 'full read after count 0 should return original data');
  });

  it('getBytes_withPositiveCount – respects count and coerces numeric strings', function () {
    const testCases = [
      { count: 2, expected: 'ab', description: 'count 2' },
      { count: 5, expected: 'abcd', description: 'count exceeds length' },
      { count: '3', expected: 'abc', description: 'numeric string count' }
    ];

    testCases.forEach(({ count, expected, description }) => {
      const buffer = makeBuffer('abcd');
      const result = buffer.getBytes(count);
      assert.strictEqual(result, expected, `${description}: should return correct bytes`);
      // Verify the read pointer advanced correctly
      const remaining = buffer.bytes(); // bytes without advancing
      const expectedRemaining = buffer.isEmpty() ? '' : 'abcd'.slice(expected.length);
      assert.strictEqual(remaining, expectedRemaining, `${description}: remaining bytes should match`);
    });
  });

  it('getBytes_afterPartialRead – second call returns the rest of the buffer', function () {
    const buffer = makeBuffer('abcd');
    const first = buffer.getBytes(2);
    assert.strictEqual(first, 'ab', 'first call should return "ab"');
    const second = buffer.getBytes(2);
    assert.strictEqual(second, 'cd', 'second call should return remaining "cd"');
    assert.strictEqual(buffer.isEmpty(), true, 'buffer should be empty after second read');
  });

  it('getBytes_negativeCount – negative count yields empty string and moves read pointer backward', function () {
    const buffer = makeBuffer('abcd');
    const result = buffer.getBytes(-2);
    // According to the implementation, a negative count is truthy, Math.min
    // clamps it to -2, slice returns empty string.
    assert.strictEqual(result, '', 'negative count should return empty string');
    // The read pointer is decremented by the negative count.
    assert.strictEqual(buffer.read, -2, 'read pointer should be -2 after negative count');
    // Length becomes data length minus read pointer (4 - (-2) = 6)
    assert.strictEqual(buffer.length(), 6, 'length reflects the new (incorrect) read pointer');
  });

  it('getBytes_NaNCount – NaN is treated as no count, returns all bytes and clears buffer', function () {
    const buffer = makeBuffer('abcd');
    const result = buffer.getBytes(NaN);
    assert.strictEqual(result, 'abcd', 'NaN count should return all bytes');
    assert.strictEqual(buffer.isEmpty(), true, 'buffer should be empty after NaN count read');
    // Subsequent reads should be empty
    assert.strictEqual(buffer.getBytes(), '', 'subsequent getBytes should return empty string');
  });
});
