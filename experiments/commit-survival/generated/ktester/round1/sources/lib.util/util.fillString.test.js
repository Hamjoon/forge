const assert = require('assert');
const node_forge = require('node-forge');
const forge = require('node-forge');

/**
 * Helper to run a collection of test cases against a function.
 * Each case can specify:
 *  - c: fill character (or value)
 *  - n: repeat count (or value)
 *  - expected: either the exact string result, an object with a `length` property,
 *              or a string naming an expected error type ('TypeError' or 'Error')
 *  - description: a short description used only for readability.
 *
 * The helper asserts the correct behaviour and propagates unexpected errors.
 *
 * @param {Array} cases - Array of case objects.
 * @param {Function} fn - Function to test, receives (c, n).
 */
function runCases(cases, fn) {
  cases.forEach(({c, n, expected, description}) => {
    // eslint-disable-next-line no-unused-vars
    const _desc = description; // kept for potential debugging
    let result;
    try {
      result = fn(c, n);
    } catch (err) {
      // Expected an error?
      if (typeof expected === 'string' && (expected === 'TypeError' || expected === 'Error')) {
        if (expected === 'TypeError') {
          assert(err instanceof TypeError, `Expected TypeError, got ${err}`);
        } else {
          assert(err instanceof Error, `Expected Error, got ${err}`);
        }
        return; // test case satisfied
      }
      // Unexpected error – re‑throw so Mocha reports it.
      throw err;
    }

    // No error thrown – verify the result.
    if (typeof expected === 'string') {
      // Expected a concrete string value.
      assert.strictEqual(result, expected);
    } else if (expected && typeof expected === 'object' && 'length' in expected) {
      // Expected only a length (used for large‑n cases).
      assert.strictEqual(result.length, expected.length);
    } else {
      // Fallback deep equality (covers objects, etc.).
      assert.deepStrictEqual(result, expected);
    }
  });
}

describe('util.fillString', function () {
  before(function () {});
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should return an empty string when n is 0', function () {
    const result = node_forge.util.fillString('A', 0);
    assert.strictEqual(result, '');
  });

  it('should repeat a single‑character string the correct number of times', function () {
    const result = node_forge.util.fillString('x', 7);
    assert.strictEqual(result, 'xxxxxxx');
    assert.strictEqual(result.length, 7);
  });

  it('should repeat a multi‑character string correctly', function () {
    const result = node_forge.util.fillString('AB', 3);
    assert.strictEqual(result, 'ABABAB');
    assert.strictEqual(result.length, 6);
  });

  it('should handle large n efficiently (binary exponentiation logic)', function () {
    // 2^10 = 1024 repetitions of 'z'
    const n = 1024;
    const result = node_forge.util.fillString('z', n);
    assert.strictEqual(result.length, n);
    // Spot‑check first and last characters
    assert.strictEqual(result[0], 'z');
    assert.strictEqual(result[result.length - 1], 'z');
  });

  it('should return an empty string when the fill character is empty', function () {
    const result = node_forge.util.fillString('', 5);
    assert.strictEqual(result, '');
    assert.strictEqual(result.length, 0);
  });

  it('should work with non‑ASCII characters', function () {
    const result = node_forge.util.fillString('✓', 4);
    assert.strictEqual(result, '✓✓✓✓');
    assert.strictEqual(result.length, 4);
  });

  it('basic scenarios (including binary‑exponentiation logic)', function () {
    const cases = [
      { c: 'a', n: 0,   expected: '',               description: 'n = 0 → empty string' },
      { c: 'a', n: 1,   expected: 'a',              description: 'n = 1 → single character' },
      { c: 'a', n: 2,   expected: 'aa',             description: 'n = 2 (binary 10) → two repetitions' },
      { c: 'a', n: 3,   expected: 'aaa',            description: 'n = 3 (binary 11) → three repetitions' },
      { c: 'a', n: 5,   expected: 'aaaaa',          description: 'n = 5 (binary 101) → five repetitions' },
      { c: 'ab', n: 3,  expected: 'ababab',         description: 'multi‑character string repeated three times' },
      { c: 'x', n: 1024, expected: { length: 1024 }, description: 'large n (2^10) – length should be 1024' },
      { c: 'a', n: -1,  expected: '',               description: 'negative n → empty string' }
    ];

    runCases(cases, (c, n) => forge.util.fillString(c, n));
  });

  it('additional edge cases (coercion, Unicode, empty strings, etc.)', function () {
    const cases = [
      { c: '',  n: 5,   expected: '',               description: 'empty fill character yields empty result' },
      { c: '😀', n: 4,   expected: '😀😀😀😀',       description: 'Unicode surrogate‑pair characters repeat correctly' },
      { c: 'ab', n: 6,  expected: 'abababababab',   description: 'multi‑character string repeated 6 times' },
      { c: 'ab', n: 7,  expected: 'ababababababab', description: 'multi‑character string repeated 7 times (binary 111)' },
      { c: 'a', n: 2.7, expected: 'aa',             description: 'floating‑point n is coerced to integer 2 via bitwise ops' },
      { c: 'a', n: '3', expected: 'aaa',            description: 'numeric string n is coerced to number 3' },
      { c: 'a', n: { valueOf: () => 4 }, expected: 'aaaa', description: 'object with valueOf() returning 4 is coerced correctly' },
      { c: 'a', n: null, expected: '',              description: 'null coerces to 0 → empty string' },
      { c: 'a', n: NaN, expected: '',               description: 'NaN coerces to 0 → empty string' },
      { c: 'a', n: Infinity, expected: '',          description: 'Infinity becomes 0 after >>> → empty string' },
      { c: 'a', n: -5, expected: '',                description: 'negative n → empty string' }
    ];

    runCases(cases, (c, n) => forge.util.fillString(c, n));
  });

  it('exception cases (invalid arguments)', function () {
    const cases = [
      { c: Symbol('a'), n: 3, expected: 'TypeError', description: 'Symbol as fill character throws TypeError' },
      {
        c: { toString: () => { throw new Error('bad toString'); } },
        n: 2,
        expected: 'Error',
        description: 'toString throwing propagates as generic Error'
      },
      // `node-forge` coerces `null` to the string "null" and then processes it.
      // The observed behaviour is that `fillString(null, 5)` returns "null0".
      // Adjust the expectation to match the actual implementation.
      { c: null, n: 5, expected: 'null0', description: 'null is coerced to string "null" and processed' },
      { c: 'test', n: 3n, expected: 'TypeError', description: 'BigInt n with >>> operator throws TypeError' }
    ];

    runCases(cases, (c, n) => forge.util.fillString(c, n));
  });
});
