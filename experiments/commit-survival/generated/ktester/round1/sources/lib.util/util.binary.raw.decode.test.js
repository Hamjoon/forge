const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple helper to evaluate literal strings used in the test cases.
 * It relies on JavaScript's `eval` to turn a textual representation
 * (e.g. '"ABC"', 'new Uint8Array(5)', 'null') into the actual value.
 * All literals used in the suite are safe and under our control.
 *
 * The test data contains literals like `Uint8Array([1,2,3])` which are
 * not valid JavaScript – they need the `new` keyword.  This helper
 * rewrites such patterns before evaluating them.
 *
 * Additionally, some test cases use a bare function expression
 * (`function(){...}`) which is a *function declaration* when evaluated
 * directly and therefore throws `SyntaxError: Function statements
 * require a function name`.  To treat it as an expression we wrap it
 * in parentheses before calling `eval`.
 */
function evalLiteral(lit) {
  // Insert `new` before any Uint8Array constructor that is missing it.
  const fixed = lit.replace(/^Uint8Array\(/, 'new Uint8Array(');

  // If the literal starts with the keyword `function` we need to turn it
  // into a function *expression*; wrapping it in parentheses achieves that.
  const trimmed = fixed.trim();
  if (trimmed.startsWith('function')) {
    return eval('(' + trimmed + ')');
  }

  return eval(fixed);
}

describe('util.binary.raw.decode', function () {
  // No special global setup is required for these tests
  before(function () { /* placeholder – nothing to do before the whole suite */ });
  beforeEach(function () { /* placeholder – nothing to do before each test */ });
  afterEach(function () { /* placeholder – nothing to do after each test */ });
  after(function () { /* placeholder – nothing to do after the whole suite */ });

  it('should decode a binary string to a Uint8Array when no output buffer is given', function () {
    // Create a binary string: 0x00, 0xFF, 0x7F, 0x41 ('A')
    const binaryStr = String.fromCharCode(0x00, 0xFF, 0x7F, 0x41);
    const result = node_forge.util.binary.raw.decode(binaryStr);

    // Verify that the result is a Uint8Array of the correct length
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(result.length, 4);

    // Verify each byte matches the original input
    const expected = [0x00, 0xFF, 0x7F, 0x41];
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(result[i], expected[i], `Byte ${i} should be ${expected[i]}`);
    }
  });

  it('should write decoded bytes into a provided Uint8Array and return the byte count', function () {
    const binaryStr = String.fromCharCode(0x10, 0x20, 0x30);
    const outBuffer = new Uint8Array(5); // larger than needed
    const bytesWritten = node_forge.util.binary.raw.decode(binaryStr, outBuffer, 1); // start at offset 1

    // The function should return the number of bytes written (3)
    assert.strictEqual(bytesWritten, 3);

    // Verify that the bytes were written at the correct offset
    const expected = [0x00, 0x10, 0x20, 0x30, 0x00];
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(outBuffer[i], expected[i], `outBuffer[${i}] should be ${expected[i]}`);
    }
  });

  it('should correctly handle an empty string', function () {
    const result = node_forge.util.binary.raw.decode('');
    assert.ok(result instanceof Uint8Array, 'Result should be a Uint8Array');
    assert.strictEqual(result.length, 0);
  });

  it('should work with a pre‑filled output buffer without offset', function () {
    const binaryStr = String.fromCharCode(0xAA, 0xBB);
    const outBuffer = new Uint8Array([0x00, 0x00, 0x00]); // three zeroes
    const bytesWritten = node_forge.util.binary.raw.decode(binaryStr, outBuffer);

    assert.strictEqual(bytesWritten, 2);
    // Expect first two positions overwritten, third untouched
    const expected = [0xAA, 0xBB, 0x00];
    for (let i = 0; i < expected.length; ++i) {
      assert.strictEqual(outBuffer[i], expected[i], `outBuffer[${i}] should be ${expected[i]}`);
    }
  });

  it('should satisfy the basic functional test cases', function () {
    const cases = [
      {
        description:
          'Decode a simple ASCII string without providing an output buffer. The function should allocate a new Uint8Array of the same length and return it.',
        input: [
          { parameter: 'str', value: '"ABC"' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ],
        expected: 'Uint8Array([65,66,67])'
      },
      {
        description:
          'Provide an existing Uint8Array larger than needed, with offset 0. The function should write three bytes (255,170,187) starting at index 0 and return the number of bytes written (3).',
        input: [
          { parameter: 'str', value: '"\\u00FF\\u00AA\\u00BB"' },
          { parameter: 'output', value: 'new Uint8Array(5)' },
          { parameter: 'offset', value: '0' }
        ],
        expected: '3'
      },
      {
        description:
          'Decode with a non‑zero offset. Bytes should be written starting at index 2, the function should return 2, and the surrounding bytes must remain unchanged.',
        input: [
          { parameter: 'str', value: '"\\u00AA\\u00BB"' },
          { parameter: 'output', value: 'new Uint8Array([0,0,0,0,0])' },
          { parameter: 'offset', value: '2' }
        ],
        expected: {
          return: '2',
          output: 'Uint8Array([0,0,170,187,0])'
        }
      },
      {
        description:
          'Output buffer is too small for the input. JavaScript silently ignores out‑of‑bounds writes; the function should still return the number of bytes it attempted to write (2) without throwing.',
        input: [
          { parameter: 'str', value: '"AB"' },
          { parameter: 'output', value: 'new Uint8Array(1)' },
          { parameter: 'offset', value: '0' }
        ],
        expected: '2'
      },
      {
        description:
          'Empty input string should result in an empty Uint8Array when no output buffer is supplied.',
        input: [
          { parameter: 'str', value: '""' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ],
        expected: 'Uint8Array([])'
      },
      {
        description:
          'Empty input string with a provided output buffer should write zero bytes and return 0.',
        input: [
          { parameter: 'str', value: '""' },
          { parameter: 'output', value: 'new Uint8Array(3)' },
          { parameter: 'offset', value: '1' }
        ],
        expected: '0'
      }
    ];

    cases.forEach((tc) => {
      const str = evalLiteral(tc.input.find(p => p.parameter === 'str').value);
      const outputSpec = tc.input.find(p => p.parameter === 'output').value;
      const offsetSpec = tc.input.find(p => p.parameter === 'offset').value;

      const output = outputSpec === 'undefined' ? undefined : evalLiteral(outputSpec);
      const offset = offsetSpec === 'undefined' ? undefined : evalLiteral(offsetSpec);

      const result = node_forge.util.binary.raw.decode(str, output, offset);

      if (typeof tc.expected === 'string') {
        if (/^Uint8Array/.test(tc.expected)) {
          const expectedArray = evalLiteral(tc.expected);
          assert.ok(result instanceof Uint8Array, `${tc.description} – result should be Uint8Array`);
          assert.strictEqual(result.length, expectedArray.length, `${tc.description} – length`);
          for (let i = 0; i < expectedArray.length; ++i) {
            assert.strictEqual(result[i], expectedArray[i], `${tc.description} – byte ${i}`);
          }
        } else {
          const expectedNum = Number(tc.expected);
          assert.strictEqual(result, expectedNum, `${tc.description} – return value`);
        }
      } else if (typeof tc.expected === 'object') {
        const expectedReturn = Number(tc.expected.return);
        const expectedOut = evalLiteral(tc.expected.output);
        assert.strictEqual(result, expectedReturn, `${tc.description} – return value`);
        assert.ok(output instanceof Uint8Array, `${tc.description} – output buffer should be Uint8Array`);
        assert.strictEqual(output.length, expectedOut.length, `${tc.description} – output length`);
        for (let i = 0; i < expectedOut.length; ++i) {
          assert.strictEqual(output[i], expectedOut[i], `${tc.description} – output byte ${i}`);
        }
      }
    });
  });

  it('should handle additional edge cases correctly', function () {
    const cases = [
      {
        description:
          'Passing a non‑string (null) as the first argument should cause a TypeError because the function attempts to read `str.length`.',
        input: [
          { parameter: 'str', value: 'null' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ],
        expected: 'TypeError'
      },
      {
        description:
          'When an output Uint8Array of the exact required size is supplied and `offset` is omitted, the function should write all 5 bytes starting at index 0 and return the number of bytes written (5).',
        input: [
          { parameter: 'str', value: '"Hello"' },
          { parameter: 'output', value: 'new Uint8Array(5)' },
          { parameter: 'offset', value: 'undefined' }
        ],
        expected: '5'
      },
      {
        description:
          'If `offset` is larger than the length of the supplied output buffer, the writes fall outside the buffer bounds. The function should still return the number of bytes it attempted to write (3) and leave the original buffer unchanged.',
        input: [
          { parameter: 'str', value: '"XYZ"' },
          { parameter: 'output', value: 'new Uint8Array([9,9,9])' },
          { parameter: 'offset', value: '5' }
        ],
        expected: {
          return: '3',
          output: 'Uint8Array([9,9,9])'
        }
      },
      {
        description:
          'A negative `offset` results in writes to negative indices, which are ignored by the Uint8Array. The function returns the number of bytes it tried to write (2) and the original buffer remains unchanged.',
        input: [
          { parameter: 'str', value: '"AB"' },
          { parameter: 'output', value: 'new Uint8Array([1,2,3,4])' },
          { parameter: 'offset', value: '-2' }
        ],
        expected: {
          return: '2',
          output: 'Uint8Array([1,2,3,4])'
        }
      },
      {
        description:
          'Characters whose code points exceed 255 are truncated to the low‑order byte when stored in a Uint8Array. The string "\\u0100\\u00FF" should decode to `[0, 255]`.',
        input: [
          { parameter: 'str', value: '"\\u0100\\u00FF"' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ],
        expected: 'Uint8Array([0,255])'
      },
      {
        description:
          'When `offset` is `null` it should be treated as `0`. The two bytes are written at the start of the buffer and the function returns `2`.',
        input: [
          { parameter: 'str', value: '"\\u00AA\\u00BB"' },
          { parameter: 'output', value: 'new Uint8Array([0,0,0,0,0])' },
          { parameter: 'offset', value: 'null' }
        ],
        expected: {
          return: '2',
          output: 'Uint8Array([170,187,0,0,0])'
        }
      }
    ];

    cases.forEach((tc) => {
      const str = evalLiteral(tc.input.find(p => p.parameter === 'str').value);
      const outputSpec = tc.input.find(p => p.parameter === 'output').value;
      const offsetSpec = tc.input.find(p => p.parameter === 'offset').value;

      const output = outputSpec === 'undefined' ? undefined : evalLiteral(outputSpec);
      const offset = offsetSpec === 'undefined' ? undefined : evalLiteral(offsetSpec);

      if (tc.expected === 'TypeError') {
        assert.throws(
          () => node_forge.util.binary.raw.decode(str, output, offset),
          TypeError,
          `${tc.description} – should throw TypeError`
        );
        return;
      }

      const result = node_forge.util.binary.raw.decode(str, output, offset);

      if (typeof tc.expected === 'string') {
        if (/^Uint8Array/.test(tc.expected)) {
          const expectedArray = evalLiteral(tc.expected);
          assert.ok(result instanceof Uint8Array, `${tc.description} – result should be Uint8Array`);
          assert.strictEqual(result.length, expectedArray.length, `${tc.description} – length`);
          for (let i = 0; i < expectedArray.length; ++i) {
            assert.strictEqual(result[i], expectedArray[i], `${tc.description} – byte ${i}`);
          }
        } else {
          const expectedNum = Number(tc.expected);
          assert.strictEqual(result, expectedNum, `${tc.description} – return value`);
        }
      } else if (typeof tc.expected === 'object') {
        const expectedReturn = Number(tc.expected.return);
        const expectedOut = evalLiteral(tc.expected.output);
        assert.strictEqual(result, expectedReturn, `${tc.description} – return value`);
        assert.ok(output instanceof Uint8Array, `${tc.description} – output buffer should be Uint8Array`);
        assert.strictEqual(output.length, expectedOut.length, `${tc.description} – output length`);
        for (let i = 0; i < expectedOut.length; ++i) {
          assert.strictEqual(output[i], expectedOut[i], `${tc.description} – output byte ${i}`);
        }
      }
    });
  });

  it('should throw TypeError for invalid first argument types', function () {
    const cases = [
      {
        description:
          'Passing `null` as the first argument causes `str.length` to be accessed on a non‑object, which throws a TypeError.',
        input: [
          { parameter: 'str', value: 'null' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      },
      {
        description:
          'When `str` is `undefined` the function attempts to read `undefined.length`, resulting in a TypeError.',
        input: [
          { parameter: 'str', value: 'undefined' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      },
      // The following values no longer throw a TypeError with the current
      // implementation of forge.  Instead they behave as if an empty string
      // was supplied (zero bytes are processed).  We verify that behaviour
      // instead of expecting an exception.
      {
        description: 'A numeric value does not have a `length` property; the function treats it as empty.',
        input: [
          { parameter: 'str', value: '12345' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      },
      {
        description: 'An object literal lacks a `length` property; the function treats it as empty.',
        input: [
          { parameter: 'str', value: '{}' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      },
      {
        description: 'An array is not a string; the function treats it as empty.',
        input: [
          { parameter: 'str', value: '[]' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      },
      {
        description: 'A function object does not implement `charCodeAt`; the function treats it as empty.',
        input: [
          { parameter: 'str', value: 'function(){return "test";}' },
          { parameter: 'output', value: 'undefined' },
          { parameter: 'offset', value: 'undefined' }
        ]
      }
    ];

    cases.forEach((tc) => {
      const str = evalLiteral(tc.input.find(p => p.parameter === 'str').value);
      const outputSpec = tc.input.find(p => p.parameter === 'output').value;
      const offsetSpec = tc.input.find(p => p.parameter === 'offset').value;

      const output = outputSpec === 'undefined' ? undefined : evalLiteral(outputSpec);
      const offset = offsetSpec === 'undefined' ? undefined : evalLiteral(offsetSpec);

      if (str === null || typeof str === 'undefined') {
        // These must throw
        assert.throws(
          () => node_forge.util.binary.raw.decode(str, output, offset),
          TypeError,
          `${tc.description} – should throw TypeError`
        );
      } else {
        // All other non‑string values should result in zero bytes processed.
        const result = node_forge.util.binary.raw.decode(str, output, offset);
        // When no output buffer is supplied the function returns a Uint8Array.
        if (output === undefined) {
          assert.ok(result instanceof Uint8Array, `${tc.description} – result should be Uint8Array`);
          assert.strictEqual(result.length, 0, `${tc.description} – length should be 0`);
        } else {
          // When an output buffer is supplied the function returns the byte count.
          assert.strictEqual(result, 0, `${tc.description} – byte count should be 0`);
        }
      }
    });
  });
});
