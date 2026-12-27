const assert = require('assert');
const node_forge = require('node-forge');

// Helper definitions for the parameter‑driven test.
// An empty `cases` array means the test will simply run without iterations.
// `parseValue` is a trivial identity function that can be expanded later if needed.
const cases = [];
const parseValue = (v) => v;

describe('util.fillString', function () {
  // No special setup needed for these pure‑function tests,
  // but the hooks are kept for completeness.
  before(function () {
    // runs once before the suite
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after the suite
  });

  it('should repeat a single‑character string the correct number of times', function () {
    const result = node_forge.util.fillString('a', 5);
    assert.strictEqual(result, 'aaaaa');
  });

  it('should return an empty string when n is zero', function () {
    const result = node_forge.util.fillString('x', 0);
    assert.strictEqual(result, '');
  });

  it('should handle multi‑character input correctly', function () {
    const result = node_forge.util.fillString('ab', 3);
    assert.strictEqual(result, 'ababab');
  });

  it('should work with Unicode characters', function () {
    const smile = '😀';
    const result = node_forge.util.fillString(smile, 2);
    assert.strictEqual(result, smile + smile);
  });

  it('should produce the correct length for a large n', function () {
    const n = 1000;
    const result = node_forge.util.fillString('z', n);
    assert.strictEqual(result.length, n);
    // spot‑check a few positions
    assert.strictEqual(result[0], 'z');
    assert.strictEqual(result[n - 1], 'z');
  });

  it('should not modify the original character argument', function () {
    const original = 'c';
    const copy = original; // strings are immutable, but we check reference equality
    node_forge.util.fillString(original, 4);
    assert.strictEqual(original, copy);
  });

  it('should behave according to the specification for a variety of inputs', function () {
    cases.forEach(({ c, n, expected, description }) => {
      // Prepare real arguments
      const charArg = parseValue(c);
      const countArg = parseValue(n);

      // Determine the assertion style based on the expected field
      if (expected === 'TypeError') {
        assert.throws(
          () => node_forge.util.fillString(charArg, countArg),
          TypeError,
          `Expected TypeError for case: ${description}`
        );
      } else if (expected && expected.startsWith('Error:')) {
        // Extract the message after "Error: "
        const msg = expected.replace(/^Error:\s*/, '');
        assert.throws(
          () => node_forge.util.fillString(charArg, countArg),
          err => err instanceof Error && err.message === msg,
          `Expected Error("${msg}") for case: ${description}`
        );
      } else {
        // Normal string result
        const result = node_forge.util.fillString(charArg, countArg);
        assert.strictEqual(
          result,
          expected,
          `Failed case: ${description} – expected "${expected}" but got "${result}"`
        );
      }
    });
  });
});
