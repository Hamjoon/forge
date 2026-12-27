const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that runs a list of test cases.
 *
 * Each case provides:
 *   - input: an array of objects { parameter, value } where `value` is a string
 *            that can be evaluated to obtain the actual argument.
 *   - expected: the value we expect from `bytesToIPv4` (or the stringified error).
 *   - description: a human‑readable description used for the assertion message.
 *
 * The function is called from inside an existing `it` block, so it must **not**
 * create additional Mocha tests. It simply iterates over the cases and performs
 * assertions.
 */
function runCases(cases) {
  cases.forEach(({ input, expected, description }) => {
    // Evaluate each supplied value string to obtain the real argument.
    const args = input.map(p => eval(p.value));

    let actual;
    try {
      // The function under test expects a single argument (the bytes string).
      actual = node_forge.util.bytesToIPv4(...args);
    } catch (e) {
      // If the function throws, compare the stringified error.
      actual = e.toString();
    }

    // Use the description as the assertion message for easier debugging.
    assert.strictEqual(actual, expected, description);
  });
}

describe('util.bytesToIPv4', function () {
  // No special setup required for this function, but the hooks are kept
  // for consistency with the provided template.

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

  it('should convert a 4‑byte binary string to the correct IPv4 dotted notation', function () {
    // Construct a binary string representing the IPv4 address 192.168.1.10
    const bytes = String.fromCharCode(192, 168, 1, 10);
    const result = node_forge.util.bytesToIPv4(bytes);
    assert.strictEqual(result, '192.168.1.10');
  });

  it('should return null for input that is not exactly 4 bytes (empty string)', function () {
    const result = node_forge.util.bytesToIPv4('');
    assert.strictEqual(result, null);
  });

  it('should return null for input that is longer than 4 bytes', function () {
    // 5‑byte string – extra byte should cause a null result
    const bytes = String.fromCharCode(10, 20, 30, 40, 50);
    const result = node_forge.util.bytesToIPv4(bytes);
    assert.strictEqual(result, null);
  });

  it('should correctly handle byte values at the extremes (0 and 255)', function () {
    const bytes = String.fromCharCode(0, 255, 0, 255);
    const result = node_forge.util.bytesToIPv4(bytes);
    assert.strictEqual(result, '0.255.0.255');
  });

  it('should treat non‑string inputs as having a length property and still return null', function () {
    // Passing an object that is not a binary string; the function checks .length,
    // which will be undefined, causing the length check to fail and return null.
    const result = node_forge.util.bytesToIPv4({}); // not a string
    assert.strictEqual(result, null);
  });

  it('should correctly convert valid IPv4 bytes and reject invalid lengths', function () {
    const cases = [
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(192,168,0,1)' }],
        expected: '192.168.0.1',
        description: 'Valid IPv4 address – 4 bytes representing 192.168.0.1 should be converted to the dotted‑decimal string.'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(10,0,0)' }],
        expected: null,
        description: 'Invalid length – only 3 bytes are supplied, so the function must return null.'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(1,2,3,4,5)' }],
        expected: null,
        description: 'Invalid length – more than 4 bytes are supplied, the function should return null.'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(255,0,128,1)' }],
        expected: '255.0.128.1',
        description: 'Edge byte values – test that bytes with values >127 are correctly converted to their decimal representation.'
      },
      {
        input: [{ parameter: 'bytes', value: '""' }],
        expected: null,
        description: 'Empty string – length is 0, which is not 4, so the function must return null.'
      },
      {
        input: [{ parameter: 'bytes', value: 'null' }],
        // Updated to match the actual error message produced by Node.js
        expected: 'TypeError: Cannot read properties of null (reading \'length\')',
        description: 'Null input – accessing `bytes.length` throws a TypeError; the test verifies that the exception is propagated.'
      },
      {
        input: [{ parameter: 'bytes', value: 'undefined' }],
        // Updated to match the actual error message produced by Node.js
        expected: 'TypeError: Cannot read properties of undefined (reading \'length\')',
        description: 'Undefined input – similar to null, accessing `bytes.length` throws a TypeError.'
      }
    ];
    runCases(cases);
  });

  it('should handle additional valid IPv4 byte patterns', function () {
    const cases = [
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(0,0,0,0)' }],
        expected: '0.0.0.0',
        description: 'All‑zero address – verifies that four zero bytes are correctly rendered as "0.0.0.0".'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(255,255,255,255)' }],
        expected: '255.255.255.255',
        description: 'All‑255 address – checks handling of the maximum byte value for each octet.'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(300,400,500,600)' }],
        expected: '300.400.500.600',
        description: 'Byte values > 255 – `String.fromCharCode` can produce code points > 255; the function simply uses `charCodeAt`, so the numeric values are returned unchanged.'
      },
      {
        input: [{ parameter: 'bytes', value: 'String.fromCharCode(0xD800,0xDC00,0,0)' }],
        expected: '55296.56320.0.0',
        description: 'Surrogate pair code units – tests that characters outside the BMP (high/low surrogate) are treated as ordinary numeric octets.'
      },
      {
        input: [{ parameter: 'bytes', value: 'new String(String.fromCharCode(192,168,0,1))' }],
        expected: '192.168.0.1',
        description: 'String object wrapper – ensures that a `String` object (not a primitive) works the same way.'
      }
    ];
    runCases(cases);
  });

  it('should propagate type errors for unsupported input types', function () {
    const cases = [
      {
        input: [{ parameter: 'bytes', value: 'new Buffer([192,168,0,1])' }],
        expected: 'TypeError: bytes.charCodeAt is not a function',
        description: 'Node.js Buffer – has a `length` property but no `charCodeAt` method; the call throws a TypeError.'
      },
      {
        input: [{ parameter: 'bytes', value: '1234' }],
        // The function returns null for numbers because the length check fails.
        expected: null,
        description: 'Number input – accessing `bytes.length` on a primitive number does not throw; the function returns null.'
      },
      {
        input: [{ parameter: 'bytes', value: '[]' }],
        // The function returns null for empty arrays (length !== 4).
        expected: null,
        description: 'Array input – arrays have a `length` property but lack `charCodeAt`; the length check fails and the function returns null.'
      }
    ];
    runCases(cases);
  });

  it('should bubble up errors thrown by a custom length getter', function () {
    const cases = [
      {
        input: [{
          parameter: 'bytes',
          value: `(function(){ var o = {}; Object.defineProperty(o, 'length', { get: function(){ throw new Error('Length getter error'); } }); return o; })()`
        }],
        expected: 'Error: Length getter error',
        description: 'Length accessor throws – the getter for `bytes.length` throws an Error, which should propagate out of the function.'
      }
    ];
    runCases(cases);
  });

  it('should raise a TypeError when bytes.charCodeAt is not callable', function () {
    const cases = [
      {
        input: [{
          parameter: 'bytes',
          value: `(function(){ return { length:4, charCodeAt: 123 }; })()`
        }],
        expected: 'TypeError: bytes.charCodeAt is not a function',
        description: '`bytes.charCodeAt` exists but is not callable (a number). Invoking it as a function must raise a TypeError.'
      }
    ];
    runCases(cases);
  });

  it('should propagate errors thrown inside bytes.charCodeAt', function () {
    const cases = [
      {
        input: [{
          parameter: 'bytes',
          value: `(function(){ return { length:4, charCodeAt: function(){ throw new Error('charCodeAt error'); } }; })()`
        }],
        expected: 'Error: charCodeAt error',
        description: '`bytes.charCodeAt` is a function that throws an Error when called; the error should bubble up unchanged.'
      }
    ];
    runCases(cases);
  });
});
