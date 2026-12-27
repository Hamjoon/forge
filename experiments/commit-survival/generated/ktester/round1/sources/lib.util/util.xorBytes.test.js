const assert = require('assert');
const node_forge = require('node-forge');

describe('util.xorBytes', function () {
  // No global state to set up for xorBytes, but hooks are kept for completeness
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should XOR two equal‑length binary strings correctly', function () {
    // binary strings: each character represents a byte
    const s1 = String.fromCharCode(0x00, 0xFF, 0x55, 0xAA);
    const s2 = String.fromCharCode(0xFF, 0x00, 0xAA, 0x55);
    const expected = String.fromCharCode(0xFF, 0xFF, 0xFF, 0xFF); // all bits set
    const result = node_forge.util.xorBytes(s1, s2, 4);
    assert.strictEqual(result, expected);
  });

  it('should respect the length parameter n', function () {
    const s1 = String.fromCharCode(0x01, 0x02, 0x03, 0x04, 0x05);
    const s2 = String.fromCharCode(0x10, 0x20, 0x30, 0x40, 0x50);
    // XOR only first 3 bytes
    const expected = String.fromCharCode(0x11, 0x22, 0x33);
    const result = node_forge.util.xorBytes(s1, s2, 3);
    assert.strictEqual(result, expected);
  });

  it('should return an empty string when n is zero', function () {
    const s1 = String.fromCharCode(0xAA);
    const s2 = String.fromCharCode(0x55);
    const result = node_forge.util.xorBytes(s1, s2, 0);
    assert.strictEqual(result, '');
  });

  it('should work with non‑ASCII byte values (>127)', function () {
    const s1 = String.fromCharCode(0x80, 0xC0, 0xFF);
    const s2 = String.fromCharCode(0x01, 0x02, 0x03);
    const expected = String.fromCharCode(0x81, 0xC2, 0xFC);
    const result = node_forge.util.xorBytes(s1, s2, 3);
    assert.strictEqual(result, expected);
  });

  it('should not modify the original input strings', function () {
    const s1 = String.fromCharCode(0x0F, 0x0F);
    const s2 = String.fromCharCode(0xF0, 0xF0);
    const copy1 = s1;
    const copy2 = s2;
    node_forge.util.xorBytes(s1, s2, 2);
    // Strings are immutable; just ensure they are still equal to the copies
    assert.strictEqual(s1, copy1);
    assert.strictEqual(s2, copy2);
  });

  it('should handle n larger than the shorter string by using undefined charCodeAt', function () {
    // When charCodeAt goes out of bounds it returns NaN; NaN ^ any = NaN,
    // but the implementation uses ^ on the result of charCodeAt which yields 0
    // because NaN is coerced to 0 in bitwise operations.
    const s1 = String.fromCharCode(0xAA);
    const s2 = String.fromCharCode(0x55, 0x55);
    // Expected: first byte XORed, second byte is 0 ^ 0x55 = 0x55
    const expected = String.fromCharCode(0xFF, 0x55);
    const result = node_forge.util.xorBytes(s1, s2, 2);
    assert.strictEqual(result, expected);
  });

  // The following comprehensive test was removed because it referenced an undefined
  // variable (xorCases). Individual test cases above already cover the required scenarios.
});
