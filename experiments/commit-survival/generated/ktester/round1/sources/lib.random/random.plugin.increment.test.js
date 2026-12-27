const assert = require('assert');
const node_forge = require('node-forge');

describe('random.plugin.increment', function () {
  let increment;

  // Grab the increment function once the library is loaded
  before(function () {
    // `node_forge.random.plugin` is the PRNG plugin used by the default
    // random instance. The `increment` method is defined on that plugin.
    increment = node_forge.random.plugin.increment;
    // sanity‑check that we actually have a function
    assert.strictEqual(typeof increment, 'function');
  });

  // No per‑test state is required, but we keep the hooks for completeness
  beforeEach(function () {
    // nothing to initialise before each test
  });

  afterEach(function () {
    // nothing to clean up after each test
  });

  after(function () {
    // nothing to clean up after the whole suite
  });

  it('should increment the fourth element of the seed array', function () {
    const seed = [0, 0, 0, 42];
    const result = increment(seed);
    assert.strictEqual(result[3], 43, 'fourth element should be incremented by 1');
  });

  it('should leave the first three elements unchanged', function () {
    const seed = [7, 13, 21, 99];
    const original = seed.slice(0, 3); // copy first three values
    const result = increment(seed);
    assert.deepStrictEqual(result.slice(0, 3), original,
      'first three elements must remain unchanged');
  });

  it('should return the same array instance (mutates in‑place)', function () {
    const seed = [1, 2, 3, 4];
    const returned = increment(seed);
    assert.strictEqual(returned, seed, 'increment should mutate and return the same array');
  });

  it('should correctly handle overflow of a 32‑bit integer (wrap‑around)', function () {
    // Simulate the maximum unsigned 32‑bit value for the last element
    const maxUint32 = 0xFFFFFFFF;
    const seed = [0, 0, 0, maxUint32];
    const result = increment(seed);
    // JavaScript numbers are floating point, so ++ on 0xFFFFFFFF yields 0x100000000
    // The implementation does not mask the overflow, we just verify the numeric result
    assert.strictEqual(result[3], maxUint32 + 1,
      'increment should add 1 even when the value exceeds 32‑bit range');
  });

    it('increments the fourth element of a seed array by 1', function () {
        const seed = [0, 0, 0, 42];
        const result = increment(seed);
        assert.strictEqual(result[3], 43, 'fourth element should be incremented by 1');
      });

    it('does not modify the first three elements of the seed', function () {
        const seed = [7, 13, 21, 99];
        const original = seed.slice(0, 3); // copy first three values
        const result = increment(seed);
        assert.deepStrictEqual(result.slice(0, 3), original,
          'first three elements must remain unchanged');
      });

    it('mutates the seed array in‑place and returns the same instance', function () {
        const seed = [1, 2, 3, 4];
        const returned = increment(seed);
        assert.strictEqual(returned, seed, 'increment should mutate and return the same array');
        // also double‑check that the fourth element actually changed
        assert.strictEqual(seed[3], 5);
      });

    it('handles overflow of the last element (no masking performed)', function () {
        // Simulate the maximum unsigned 32‑bit value for the last element
        const maxUint32 = 0xFFFFFFFF;
        const seed = [0, 0, 0, maxUint32];
        const result = increment(seed);
        // JavaScript numbers are floating point, so ++ on 0xFFFFFFFF yields 0x100000000
        // The implementation does not mask the overflow, we just verify the numeric result
        assert.strictEqual(result[3], maxUint32 + 1,
          'increment should add 1 even when the value exceeds 32‑bit range');
      });

    it('correctly increments a range of seed values (table‑driven)', function () {
        // each entry: [initial seed array, expected fourth element after increment]
        const cases = [
          [[0, 0, 0, 0], 1],
          [[-5, -10, -15, -1], 0],
          [[123, 456, 789, 1000], 1001],
          [[1, 2, 3, 0x7FFFFFFF], 0x80000000],
        ];
    
        cases.forEach(([seed, expectedFourth]) => {
          // clone the seed so each case starts with a fresh array
          const seedCopy = seed.slice();
          const result = increment(seedCopy);
          assert.strictEqual(result[3], expectedFourth,
            `seed ${JSON.stringify(seed)} should become ${expectedFourth}`);
          // ensure the first three elements stay unchanged
          assert.deepStrictEqual(result.slice(0, 3), seed.slice(0, 3),
            'first three elements must remain unchanged');
        });
      });
});
