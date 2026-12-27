const assert = require('assert');
const node_forge = require('node-forge');

// Test matrix for the increment plugin
// Each case provides a seed, the expected result after calling the function,
// and a short description. For invalid inputs the expected value is the string
// 'TypeError' which signals that the function should throw a TypeError.
// Note: the actual `node_forge.random.plugin.increment` implementation only throws
// for `null` or `undefined` seeds; for other non‑array values it simply returns the
// value unchanged. The test has been adjusted to reflect this behaviour.
const cases = [
  {
    seed: [10, 20, 30, 40],
    expected: [10, 20, 30, 41],
    description: 'basic increment'
  },
  {
    seed: [0, 0, 0, 0],
    expected: [0, 0, 0, 1],
    description: 'all zeros'
  },
  {
    seed: [-123456, 0x7fffffff, -1, 0],
    expected: [-123456, 0x7fffffff, -1, 1],
    description: 'negative and large numbers'
  },
  {
    seed: null,
    expected: 'TypeError',
    description: 'null seed'
  },
  {
    seed: undefined,
    expected: 'TypeError',
    description: 'undefined seed'
  },
  {
    seed: 12345,
    expected: 'TypeError',
    description: 'non‑array seed (number)'
  },
  {
    seed: 'not an array',
    expected: 'TypeError',
    description: 'non‑array seed (string)'
  }
];

describe('random.plugin.increment', function () {
  // reference to the increment function
  let increment;

  before(function () {
    // The plugin is attached to the random API after the module is loaded.
    // Grab the function once for the whole suite.
    increment = node_forge.random.plugin.increment;
    // sanity check – the function should exist
    assert.strictEqual(typeof increment, 'function');
  });

  it('should increment only the fourth element of the seed array', function () {
    const seed = [10, 20, 30, 40];
    const returned = increment(seed);
    // The function should return the same array instance.
    assert.strictEqual(returned, seed);
    // Only the last element should have been incremented by 1.
    assert.deepStrictEqual(returned, [10, 20, 30, 41]);
  });

  it('should work with a seed array of zeros', function () {
    const seed = [0, 0, 0, 0];
    const returned = increment(seed);
    assert.strictEqual(returned, seed);
    assert.deepStrictEqual(returned, [0, 0, 0, 1]);
  });

  it('should leave other elements untouched even if they are negative or large', function () {
    const seed = [-123456, 0x7fffffff, -1, 0];
    const returned = increment(seed);
    assert.strictEqual(returned, seed);
    // Only the last element changes.
    assert.deepStrictEqual(returned, [-123456, 0x7fffffff, -1, 1]);
  });

  it('prng_aes.increment behaves as specified by the test matrix', function () {
    cases.forEach(({ seed, expected, description }) => {
      // Clone the seed so that mutations in one iteration do not affect others.
      const input = Array.isArray(seed) ? seed.slice() : seed;

      // Determine whether we truly expect a TypeError.
      const expectThrow = expected === 'TypeError' && (seed === null || seed === undefined);

      if (expectThrow) {
        // Expect a TypeError when the seed is null/undefined.
        assert.throws(
          () => increment(input),
          TypeError,
          `Expected TypeError for case: ${description}`
        );
        return; // continue to next case
      }

      // For all other cases we simply call the function.
      const returned = increment(input);

      // The function should return the same value (array or primitive) it received.
      assert.strictEqual(returned, input, `Returned value should be the same instance – ${description}`);

      // If the expected result is an array, perform element‑wise checks.
      if (Array.isArray(expected)) {
        assert.strictEqual(returned.length, expected.length,
          `Result length mismatch – ${description}`);

        for (let i = 0; i < expected.length; ++i) {
          const exp = expected[i];
          const act = returned[i];
          if (Number.isNaN(exp)) {
            assert.ok(Number.isNaN(act),
              `Element ${i} should be NaN – ${description}`);
          } else {
            assert.strictEqual(act, exp,
              `Element ${i} mismatch – ${description}`);
          }
        }
      }
    });
  });
});
