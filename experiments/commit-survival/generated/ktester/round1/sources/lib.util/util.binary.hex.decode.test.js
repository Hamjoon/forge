const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.hex.decode', function () {
  // No special global setup is required for these tests,
  // but the hooks are kept for consistency and future extensions.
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

  it('should decode an even‑length hex string to a Uint8Array', function () {
    const hex = 'deadbeef';
    const result = node_forge.util.binary.hex.decode(hex);
    // Expected bytes: [0xde, 0xad, 0xbe, 0xef]
    const expected = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    assert.deepStrictEqual(result, expected);
  });

  it('should decode an odd‑length hex string, treating the first character as a single byte', function () {
    const hex = 'abc';
    const result = node_forge.util.binary.hex.decode(hex);
    // Expected: first char 'a' => 0x0a, then 'bc' => 0xbc
    const expected = new Uint8Array([0x0a, 0xbc]);
    assert.deepStrictEqual(result, expected);
  });

  it('should return an empty Uint8Array for an empty string', function () {
    const result = node_forge.util.binary.hex.decode('');
    const expected = new Uint8Array(0);
    assert.deepStrictEqual(result, expected);
  });

  it('should write into a provided Uint8Array and return the number of bytes written', function () {
    const hex = '1234';
    const out = new Uint8Array(6); // pre‑allocate larger buffer
    // Fill with a sentinel value to ensure we don't overwrite unintended bytes
    out.fill(0xff);
    const bytesWritten = node_forge.util.binary.hex.decode(hex, out, 2);
    // bytesWritten should be 2 (hex length 4 → 2 bytes)
    assert.strictEqual(bytesWritten, 2);
    // Expected layout: [0xff, 0xff, 0x12, 0x34, 0xff, 0xff]
    const expected = new Uint8Array([0xff, 0xff, 0x12, 0x34, 0xff, 0xff]);
    assert.deepStrictEqual(out, expected);
  });

  it('should default offset to 0 when only an output buffer is supplied', function () {
    const hex = 'ff00';
    const out = new Uint8Array(2);
    const bytesWritten = node_forge.util.binary.hex.decode(hex, out);
    assert.strictEqual(bytesWritten, 2);
    const expected = new Uint8Array([0xff, 0x00]);
    assert.deepStrictEqual(out, expected);
  });

  it('should correctly decode a long hex string with mixed odd/even length', function () {
    const hex = 'a1b2c3d';
    // a1 b2 c3 d -> bytes: 0x0a, 0x1b, 0x2c, 0x3d
    const result = node_forge.util.binary.hex.decode(hex);
    const expected = new Uint8Array([0x0a, 0x1b, 0x2c, 0x3d]);
    assert.deepStrictEqual(result, expected);
  });

    it('behaves as specified for all edge‑cases', function () {
        // -----------------------------------------------------------------------
        // Test matrix – copied from the JSON description.
        // -----------------------------------------------------------------------
        const cases = [
          {
            hex: '"0a1b"',
            output: 'undefined',
            offset: 'undefined',
            expected: '[10,27]',
            description: 'Even‑length hex string without an output buffer.'
          },
          {
            hex: '"abc"',
            output: 'undefined',
            offset: 'undefined',
            expected: '[10,188]',
            description: 'Odd‑length hex string without an output buffer.'
          },
          {
            hex: '"deadbeef"',
            output: 'new Uint8Array(4)',
            offset: 'undefined',
            expected: '4',
            description: 'Even‑length hex string with a pre‑allocated Uint8Array.'
          },
          {
            hex: '"c0ffee"',
            output: 'new Uint8Array([0,0,0,0,0])',
            offset: '2',
            expected: '3',
            description: 'Even‑length hex string with an explicit offset.'
          },
          {
            hex: '"f"',
            output: 'new Uint8Array(1)',
            offset: '0',
            expected: '1',
            description: 'Odd‑length single‑character hex string with an output buffer.'
          },
          {
            hex: '""',
            output: 'undefined',
            offset: 'undefined',
            expected: '[]',
            description: 'Empty hex string without an output buffer.'
          },
          {
            hex: '""',
            output: 'new Uint8Array([9,9])',
            offset: '1',
            expected: '0',
            description: 'Empty hex string with an output buffer and non‑zero offset.'
          },
          {
            hex: '"zz"',
            output: 'undefined',
            offset: 'undefined',
            expected: '[0]',
            description: 'Even‑length string with non‑hex characters.'
          },
          {
            hex: '"DEADBEEF"',
            output: 'undefined',
            offset: 'undefined',
            expected: '[222,173,190,239]',
            description: 'Upper‑case hex characters are decoded correctly.'
          },
          {
            hex: '1234',
            output: 'undefined',
            offset: 'undefined',
            expected: 'TypeError',
            description: 'Non‑string input should cause a TypeError.'
          },
          {
            hex: '"abcd"',
            output: 'new Uint8Array(1)',
            offset: 'undefined',
            expected: '2',
            description: 'Output buffer too small – function returns byte count.'
          },
          {
            hex: '"01"',
            output: 'new Uint8Array([9,9])',
            offset: '5',
            expected: '1',
            description: 'Offset beyond buffer length – function still counts the byte.'
          },
          {
            hex: '"ff00"',
            output: 'new Uint16Array(2)',
            offset: '0',
            expected: '2',
            description: 'A Uint16Array can be used as the output buffer.'
          },
          {
            hex: '"abc"',
            output: 'new Uint8Array(4)',
            offset: '1',
            expected: '2',
            description: 'Odd‑length hex string with a non‑zero offset.'
          },
          {
            hex: '"aa"',
            output: 'new Uint8Array(2)',
            offset: 'undefined',
            expected: '1',
            description: 'Even‑length hex string with an output buffer but no offset.'
          },
          {
            hex: '"a b c"',
            output: 'undefined',
            offset: 'undefined',
            expected: '[10,0,12]',
            description: 'Hex string containing whitespace.'
          },
          {
            hex: 'null',
            output: 'undefined',
            offset: 'undefined',
            expected: 'TypeError',
            description: 'hex is null – accessing .length throws.'
          },
          {
            hex: 'undefined',
            output: 'undefined',
            offset: 'undefined',
            expected: 'TypeError',
            description: 'hex is undefined – accessing .length throws.'
          },
          {
            hex: '"0a"',
            output: '5',
            offset: 'undefined',
            expected: 'TypeError',
            description: 'output is a primitive number – should throw TypeError.'
          },
          {
            hex: '{}',
            output: 'undefined',
            offset: 'undefined',
            expected: 'RangeError',
            description: 'hex is an object without length – new Uint8Array(NaN) throws.'
          },
          {
            hex: '""',
            output: 'new Uint8Array(0)',
            offset: '-1',
            expected: 'RangeError',
            description: 'Negative offset leads to out‑of‑bounds write.'
          }
        ];
    
        // -----------------------------------------------------------------------
        // Helper to turn the JSON “expected” field into a concrete value.
        // -----------------------------------------------------------------------
        function parseExpected(exp) {
          if (exp === '[]') return [];
          if (/^\[.*\]$/.test(exp)) {
            // strip brackets and split on commas
            return exp.slice(1, -1).split(',').map(v => Number(v));
          }
          if (/^\d+$/.test(exp)) return Number(exp);
          // otherwise it's an error name like "TypeError"
          return exp;
        }
    
        // -----------------------------------------------------------------------
        // Execute each case.
        // -----------------------------------------------------------------------
        cases.forEach(tc => {
          const hex = eval(tc.hex);               // may be string, number, null, etc.
          const output = eval(tc.output);         // undefined or a typed array
          const offset = eval(tc.offset);         // undefined or number
          const expected = parseExpected(tc.expected);
    
          // When an error is expected we wrap the call in assert.throws.
          if (typeof expected === 'string' && (expected.endsWith('Error'))) {
            const ErrorCtor = eval(`global.${expected}`); // e.g. TypeError
            assert.throws(() => {
              node_forge.util.binary.hex.decode(hex, output, offset);
            }, ErrorCtor, tc.description);
            return; // continue to next case
          }
    
          // Normal execution – capture the return value.
          const result = node_forge.util.binary.hex.decode(hex, output, offset);
    
          // If the expected value is an array we expect a Uint8Array result.
          if (Array.isArray(expected)) {
            assert.ok(result instanceof Uint8Array, `${tc.description} – result should be Uint8Array`);
            assert.deepStrictEqual(Array.from(result), expected, tc.description);
            return;
          }
    
          // Otherwise we expect a numeric byte‑count.
          assert.strictEqual(result, expected, tc.description);
        });
      });
});
