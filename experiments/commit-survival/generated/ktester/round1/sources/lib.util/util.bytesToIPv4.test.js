const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToIPv4', function () {
  // No special global setup is required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should convert a 4‑byte binary string to the correct IPv4 dotted notation', function () {
    // 192.168.0.1 -> [192,168,0,1]
    const bytes = String.fromCharCode(192, 168, 0, 1);
    const ip = node_forge.util.bytesToIPv4(bytes);
    assert.strictEqual(ip, '192.168.0.1');
  });

  it('should work with a Node Buffer converted to a binary string', function () {
    // 10.0.0.255 -> [10,0,0,255]
    const buf = Buffer.from([10, 0, 0, 255]); // Node Buffer
    const binary = buf.toString('binary');   // forge expects a binary‑encoded string
    const ip = node_forge.util.bytesToIPv4(binary);
    assert.strictEqual(ip, '10.0.0.255');
  });

  it('should return null when the input length is not exactly 4 bytes (too short)', function () {
    const short = String.fromCharCode(127, 0, 0); // only 3 bytes
    const result = node_forge.util.bytesToIPv4(short);
    assert.strictEqual(result, null);
  });

  it('should return null when the input length is not exactly 4 bytes (too long)', function () {
    const long = String.fromCharCode(127, 0, 0, 1, 2); // 5 bytes
    const result = node_forge.util.bytesToIPv4(long);
    assert.strictEqual(result, null);
  });

  it('should correctly handle the edge case of 0.0.0.0', function () {
    const zeroBytes = String.fromCharCode(0, 0, 0, 0);
    const ip = node_forge.util.bytesToIPv4(zeroBytes);
    assert.strictEqual(ip, '0.0.0.0');
  });

  it('should correctly handle the edge case of 255.255.255.255', function () {
    const maxBytes = String.fromCharCode(255, 255, 255, 255);
    const ip = node_forge.util.bytesToIPv4(maxBytes);
    assert.strictEqual(ip, '255.255.255.255');
  });

  it('should handle the basic test cases for util.bytesToIPv4', function () {
    const cases = [
      {
        description: 'Valid IPv4 bytes (192.168.1.1) – length is exactly 4, so the function should convert each byte via charCodeAt and join with dots.',
        input: "\"\\u00C0\\u00A8\\u0001\\u0001\"",
        expected: "192.168.1.1"
      },
      {
        description: 'Invalid length (3 bytes) – the length check fails and the function returns null.',
        input: "\"\\u007F\\u0000\\u0000\"",
        expected: null
      },
      {
        description: 'Invalid length (5 bytes) – the length check fails and the function returns null.',
        input: "\"\\u007F\\u0000\\u0000\\u0001\\u0002\"",
        expected: null
      },
      {
        description: 'Four-byte string with char codes >255 – the function does not validate octet range, it simply returns the numeric values joined by dots.',
        input: "\"\\u012C\\u0190\\u01F4\\u0258\"",
        expected: "300.400.500.600"
      },
      {
        description: 'Empty string (length 0) – length check fails, function returns null.',
        input: "\"\"",
        expected: null
      },
      {
        description: 'Non‑string object with length 4 – charCodeAt is not a function, so a TypeError is thrown.',
        input: "[1,2,3,4]",
        expected: "TypeError"
      }
    ];

    cases.forEach(({description, input, expected}) => {
      // eslint-disable-next-line no-eval
      const bytes = eval(input); // evaluate the literal / expression
      if (expected === 'TypeError' || expected === 'Error') {
        const ExpectedCtor = expected === 'TypeError' ? TypeError : Error;
        assert.throws(() => node_forge.util.bytesToIPv4(bytes), ExpectedCtor,
          `Expected ${expected} for case: ${description}`);
      } else {
        const result = node_forge.util.bytesToIPv4(bytes);
        assert.strictEqual(result, expected,
          `Unexpected result for case: ${description}`);
      }
    });
  });

  it('should handle additional edge cases for util.bytesToIPv4', function () {
    const cases = [
      {
        description: 'All zero bytes should be converted to the IPv4 string "0.0.0.0".',
        input: "\"\\u0000\\u0000\\u0000\\u0000\"",
        expected: "0.0.0.0"
      },
      {
        description: 'Maximum octet values (255) should be correctly joined, yielding "255.255.255.255".',
        input: "\"\\u00FF\\u00FF\\u00FF\\u00FF\"",
        expected: "255.255.255.255"
      },
      {
        description: 'ASCII characters are converted via their char codes (65‑68) and joined with dots.',
        input: "\"ABCD\"",
        expected: "65.66.67.68"
      },
      {
        description: 'A String object wrapper behaves like a primitive string; the function should still return the correct IPv4 address.',
        input: "new String('\\u00C0\\u00A8\\u0001\\u0001')",
        expected: "192.168.1.1"
      },
      {
        description: 'An object that mimics a string by providing `length` and a `charCodeAt` method should be accepted.',
        input: "({length:4, charCodeAt:function(i){return [10,20,30,40][i];}})",
        expected: "10.20.30.40"
      }
    ];

    cases.forEach(({description, input, expected}) => {
      // eslint-disable-next-line no-eval
      const bytes = eval(input);
      const result = node_forge.util.bytesToIPv4(bytes);
      assert.strictEqual(result, expected,
        `Unexpected result for case: ${description}`);
    });
  });

  it('should correctly propagate exception scenarios for util.bytesToIPv4', function () {
    const cases = [
      {
        description: 'Passing `null` causes a TypeError when the function tries to read `bytes.length`.',
        input: "null",
        expected: "TypeError"
      },
      {
        description: 'Passing `undefined` also triggers a TypeError on the `bytes.length` access.',
        input: "undefined",
        expected: "TypeError"
      },
      {
        description: 'A function with four declared parameters has `length === 4`, but lacks a `charCodeAt` method, resulting in a TypeError inside the loop.',
        // Wrapped in parentheses to make it a valid expression for eval
        input: "(function(a,b,c,d){})",
        expected: "TypeError"
      },
      {
        description: 'An object that provides `length` and `charCodeAt` but throws an error from `charCodeAt` propagates that Error.',
        input: "({length:4, charCodeAt:function(i){throw new Error('boom');}})",
        expected: "Error"
      }
    ];

    cases.forEach(({description, input, expected}) => {
      // eslint-disable-next-line no-eval
      const bytes = eval(input);
      const ExpectedCtor = expected === 'TypeError' ? TypeError : Error;
      assert.throws(() => node_forge.util.bytesToIPv4(bytes), ExpectedCtor,
        `Expected ${expected} for case: ${description}`);
    });
  });
});
