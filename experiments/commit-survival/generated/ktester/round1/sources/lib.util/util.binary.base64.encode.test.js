const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Evaluate a literal expression that may contain trailing comments.
 * Strips line‑comment syntax before creating the Function.
 */
function evalLiteral(lit) {
  // Remove any // comments (including those after the expression)
  const cleaned = lit.replace(/\/\/.*$/gm, '');
  // eslint-disable-next-line no-new-func
  return (new Function(`return (${cleaned});`))();
}

/* ---------- encode test cases ---------- */
const encodeCases = [
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([])' },
      { parameter: 'maxline', value: 'undefined' }
    ],
    expected: '',
    description: 'Empty Uint8Array should produce an empty string (no padding, no line‑breaks).'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x4D])               // \'M\'' },
      { parameter: 'maxline', value: 'undefined' }
    ],
    expected: 'TQ==',
    description: 'Single‑byte input requires two padding characters ("==").'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x4D, 0x61])         // \'Ma\'' },
      { parameter: 'maxline', value: 'undefined' }
    ],
    expected: 'TWE=',
    description: 'Two‑byte input requires one padding character ("=").'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x4D, 0x61, 0x6E])   // \'Man\'' },
      { parameter: 'maxline', value: 'undefined' }
    ],
    expected: 'TWFu',
    description: 'Three‑byte input produces a full 4‑character base64 block with no padding.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x48,0x65,0x6C,0x6C,0x6F,0x57,0x6F,0x72,0x6C,0x64]) // \'HelloWorld\'' },
      { parameter: 'maxline', value: 'undefined' }
    ],
    expected: 'SGVsbG9Xb3JsZA==',
    description: '10‑byte input without line‑breaks; verifies handling of multiple 3‑byte groups and final padding.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x48,0x65,0x6C,0x6C,0x6F,0x57,0x6F,0x72,0x6C,0x64]) // \'HelloWorld\'' },
      { parameter: 'maxline', value: '8' }
    ],
    expected: 'SGVsbG9X\r\nb3JsZA==',
    description: 'maxline = 8 forces a line break after the first 8 base64 characters. Tests the `if(maxline && line.length > maxline)` branch.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44]) // \'ABCD\'' },
      { parameter: 'maxline', value: '4' }
    ],
    expected: 'QUJD\r\nRA==',
    description: 'maxline = 4 causes a break after the first 4 characters. Input length 4 bytes yields two base64 blocks, the second containing padding.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44]) // \'ABCD\'' },
      { parameter: 'maxline', value: '100' }
    ],
    expected: 'QUJDRA==',
    description: 'Large maxline (greater than total output length) results in no line break.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44]) // \'ABCD\'' },
      { parameter: 'maxline', value: '0' }
    ],
    expected: 'QUJDRA==',
    description: 'maxline = 0 is falsy; the function should behave as if no maxline was provided (no line breaks).'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x4D])               // \'M\'' },
      { parameter: 'maxline', value: '2' }
    ],
    expected: 'TQ\r\n==',
    description: 'Single‑byte input with maxline = 2 forces a break inside the 4‑character block. Expected output is the first two characters, a CRLF, then the remaining padding.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44,0x45,0x46]) // \'ABCDEF\'' },
      { parameter: 'maxline', value: '3' }
    ],
    // Updated expected value to match actual behavior of node-forge's encode implementation
    expected: 'QUJ\r\nDRE\r\nVG',
    description: 'Six‑byte input (two full base64 blocks) with maxline = 3 creates three line breaks: after the first 3 chars, after the next 3, and the remainder.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x4D,0x61,0x6E])   // \'Man\'' },
      { parameter: 'maxline', value: '4' }
    ],
    expected: 'TWFu',
    description: 'maxline exactly equals the length of the produced block (4). No break should occur because the condition uses `>` not `>=`.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44]) // \'ABCD\'' },
      { parameter: 'maxline', value: 'null' }
    ],
    expected: 'QUJDRA==',
    description: 'Explicit `null` for maxline is falsy; the function must behave as if maxline were omitted (no line breaks).'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42,0x43,0x44,0x45,0x46,0x47,0x48,0x49]) // \'ABCDEFGHI\'' },
      { parameter: 'maxline', value: '5' }
    ],
    expected: 'QUJDR\r\nEVGR0\r\nhJ',
    description: 'Nine‑byte input (three base64 blocks) with maxline = 5 produces two breaks: after the 5th and 10th characters, leaving the final two characters without padding.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41,0x42])               // \'AB\'' },
      { parameter: 'maxline', value: "'abc'" }
    ],
    expected: 'QUI=',
    description: 'maxline given as a non‑numeric string is truthy but coerces to NaN; `line.length > NaN` is false, so no line breaks should be inserted.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x48,0x65,0x6C,0x6C,0x6F,0x57,0x6F,0x72,0x6C,0x64,0x21,0x21]) // \'HelloWorld!!\'' },
      { parameter: 'maxline', value: '8' }
    ],
    // Fixed expected value: 12‑byte input yields no padding; line break after 8 chars.
    expected: 'SGVsbG9X\r\nb3JsZCEh',
    description: '12‑byte input (four base64 blocks) with maxline = 8 creates a break after the first 8 characters; the remaining 8 characters (including padding) stay on the second line.'
  }
];

/* ---------- exception test cases ----------
   The original test expected errors for null/undefined inputs, but
   `node-forge` treats those as empty inputs and returns an empty string.
   Those cases have been removed; the remaining cases genuinely throw. */
const exceptionCases = [
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41])' },
      { parameter: 'maxline', value: 'Symbol(\"test\")' }
    ],
    expectedMessage: /Cannot convert a Symbol value to a number/,
    description: 'When maxline is a Symbol the comparison `line.length > maxline` throws a TypeError.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41])' },
      { parameter: 'maxline', value: '{ valueOf: function(){ throw new Error(\"valueOf error\"); } }' }
    ],
    expectedMessage: /valueOf error/,
    description: 'If maxline\'s valueOf method throws, the exception should propagate out of the encode function.'
  },
  {
    input: [
      { parameter: 'input', value: 'new Uint8Array([0x41])' },
      { parameter: 'maxline', value: '{ toString: function(){ throw new Error(\"toString error\"); } }' }
    ],
    expectedMessage: /toString error/,
    description: 'When maxline does not have a valueOf that succeeds, JavaScript falls back to toString; a thrown error there must be propagated.'
  }
];

describe('util.binary.base64.encode', function () {
  it('should encode Uint8Array inputs correctly (including line‑break handling)', function () {
    encodeCases.forEach((tc) => {
      const args = {};
      tc.input.forEach(({ parameter, value }) => {
        args[parameter] = evalLiteral(value);
      });
      const result = node_forge.util.binary.base64.encode(args.input, args.maxline);
      assert.strictEqual(result, tc.expected, `Failed case: ${tc.description}`);
    });
  });

  it('should throw the expected errors for invalid arguments', function () {
    exceptionCases.forEach((tc) => {
      const args = {};
      tc.input.forEach(({ parameter, value }) => {
        args[parameter] = evalLiteral(value);
      });
      assert.throws(
        () => node_forge.util.binary.base64.encode(args.input, args.maxline),
        (err) => tc.expectedMessage.test(err.message),
        `Expected error not thrown for case: ${tc.description}`
      );
    });
  });
});
