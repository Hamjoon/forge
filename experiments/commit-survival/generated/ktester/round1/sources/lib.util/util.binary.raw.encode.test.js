const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to evaluate a string expression in the current context.
 * Used by the dynamic test cases below.
 *
 * @param {string} expr - JavaScript expression to evaluate.
 * @returns {*} The evaluated value.
 */
function evalValue(expr) {
  // eslint-disable-next-line no-eval
  return eval(expr);
}

/**
 * A collection of normal (valid) test cases for `util.binary.raw.encode`.
 * Each case provides a description, an input expression that evaluates
 * to a Uint8Array (or a view), and an expected output expression that
 * evaluates to the correct binary string.
 */
const normalCases = [
  {
    description: 'empty Uint8Array',
    input: 'new Uint8Array([])',
    expected: '""'
  },
  {
    description: 'single byte (letter A)',
    input: 'new Uint8Array([65])',
    expected: '"A"'
  },
  {
    description: 'multiple bytes forming "Hello"',
    input: 'new Uint8Array([72,101,108,108,111])',
    expected: '"Hello"'
  },
  {
    description: 'bytes with zero and 255 values',
    input: 'new Uint8Array([0,255,65,66])',
    expected: 'String.fromCharCode(0)+String.fromCharCode(255)+"AB"'
  },
  {
    description: 'subarray view of a larger buffer',
    input: '(function(){ const b = new Uint8Array([10,20,30,40,50,60]); return b.subarray(2,5); })()',
    expected: 'String.fromCharCode(30)+String.fromCharCode(40)+String.fromCharCode(50)'
  }
];

/**
 * A collection of error‑inducing test cases. Each case supplies an
 * input expression that should cause `encode` to throw, and the name
 * of the expected error constructor.
 */
const exceptionCases = [
  {
    description: 'null input',
    input: 'null',
    expectedError: 'TypeError'
  },
  {
    description: 'undefined input',
    input: 'undefined',
    expectedError: 'TypeError'
  },
  {
    description: 'plain object instead of Uint8Array',
    input: '{}',
    expectedError: 'TypeError'
  },
  {
    description: 'string instead of Uint8Array',
    input: '"not a buffer"',
    expectedError: 'TypeError'
  },
  {
    description: 'Array of numbers',
    input: '[1,2,3]',
    expectedError: 'TypeError'
  }
];

describe('util.binary.raw.encode', function () {
  // No special setup is required for these tests, but the hooks are kept
  // for consistency with the template.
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

  it('should encode a Uint8Array to a binary string correctly', function () {
    const bytes = new Uint8Array([0, 255, 65, 66]); // 0x00, 0xFF, 'A', 'B'
    const expected = String.fromCharCode(0) + String.fromCharCode(255) + 'AB';
    const result = node_forge.util.binary.raw.encode(bytes);
    assert.strictEqual(result, expected);
  });

  it('should return an empty string when given an empty Uint8Array', function () {
    const bytes = new Uint8Array([]);
    const result = node_forge.util.binary.raw.encode(bytes);
    assert.strictEqual(result, '');
  });

  it('should correctly encode a sliced view of a larger Uint8Array', function () {
    const buffer = new Uint8Array([10, 20, 30, 40, 50, 60]);
    const slice = buffer.subarray(2, 5); // [30, 40, 50]
    const expected = String.fromCharCode(30) + String.fromCharCode(40) + String.fromCharCode(50);
    const result = node_forge.util.binary.raw.encode(slice);
    assert.strictEqual(result, expected);
  });

  it('should produce a string whose length matches the Uint8Array length', function () {
    const length = 256;
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; ++i) {
      bytes[i] = i;
    }
    const result = node_forge.util.binary.raw.encode(bytes);
    assert.strictEqual(result.length, length);
    // Verify a few random positions
    assert.strictEqual(result.charCodeAt(0), 0);
    assert.strictEqual(result.charCodeAt(127), 127);
    assert.strictEqual(result.charCodeAt(255), 255);
  });

  it('should correctly encode a large Uint8Array (e.g., 10,000 bytes)', function () {
    const size = 10000;
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; ++i) {
      bytes[i] = i % 256;
    }
    const result = node_forge.util.binary.raw.encode(bytes);
    assert.strictEqual(result.length, size);
    // Spot‑check the first, middle and last bytes
    assert.strictEqual(result.charCodeAt(0), 0);
    assert.strictEqual(result.charCodeAt(5000), 5000 % 256);
    assert.strictEqual(result.charCodeAt(size - 1), (size - 1) % 256);
  });

  it('should encode various inputs correctly', function () {
    normalCases.forEach((tc) => {
      const bytes = evalValue(tc.input);
      const expected = evalValue(tc.expected);
      const result = node_forge.util.binary.raw.encode(bytes);
      assert.strictEqual(
        result,
        expected,
        `Failed case: ${tc.description}\n` +
        `Input: ${tc.input}\n` +
        `Expected: ${JSON.stringify(expected)}\n` +
        `Got: ${JSON.stringify(result)}`
      );
    });
  });

  it('should throw the correct errors for invalid inputs', function () {
    exceptionCases.forEach((tc) => {
      const bytes = evalValue(tc.input);
      const errorCtor = evalValue(tc.expectedError);
      assert.throws(
        () => node_forge.util.binary.raw.encode(bytes),
        (err) => err instanceof errorCtor,
        `Expected ${tc.expectedError} for case: ${tc.description}`
      );
    });
  });
});
