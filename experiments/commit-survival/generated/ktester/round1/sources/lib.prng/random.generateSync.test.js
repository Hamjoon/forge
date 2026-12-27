const assert = require('assert');
const forge = require('node-forge'); // same object as node_forge
const node_forge = forge; // alias for clarity

/**
 * Creates a deterministic PRNG that always returns the string "AB"
 * from its cipher implementation. This allows the tests to predict
 * the exact output of `random.generateSync`.
 */
function createDeterministicPRNG() {
  // Dummy message‑digest implementation – satisfies internal checks.
  const dummyDigest = {
    messageLength: 32, // >= 32 satisfies the _reseedSync check
    start() {},        // no‑op
    update() {},        // no‑op
    digest() {
      return {
        getBytes() {
          return ''; // no entropy contribution needed
        }
      };
    }
  };

  const dummyMD = {
    create() {
      // Return a fresh digest object each time.
      return Object.assign({}, dummyDigest);
    }
  };

  // Deterministic plugin used by forge.prng.
  const plugin = {
    // Always returns the constant string "AB" regardless of inputs.
    cipher(key, seed) {
      return 'AB';
    },
    // No‑op increment – seed stays unchanged.
    increment(seed) {
      return seed;
    },
    // Pass‑through for key/seed formatting.
    formatKey(bytes) {
      return bytes;
    },
    formatSeed(bytes) {
      return bytes;
    },
    // Use the dummy message‑digest.
    md: dummyMD
  };

  // Create a fresh PRNG context with the deterministic plugin.
  return forge.prng.create(plugin);
}

/**
 * Replace the default PRNG with our deterministic version before each test.
 * This ensures that `node_forge.random.generateSync` behaves predictably.
 */
beforeEach(function () {
  // Install deterministic PRNG.
  node_forge.random = createDeterministicPRNG();

  // Reset the generated‑bytes counter – the PRNG starts at 0.
  node_forge.random.generated = 0;
});

/**
 * No global setup/teardown is required for node‑forge.
 */
before(function () {});
after(function () {});
afterEach(function () {});

describe('random.generateSync', function () {
  // -------------------------------------------------------------------------
  // Basic sanity checks – they work with the deterministic PRNG as well.
  // -------------------------------------------------------------------------
  it('should return a string of the requested length', function () {
    const count = 32;
    const bytes = node_forge.random.generateSync(count);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, count);
    // With our deterministic PRNG the output must be a repetition of "AB".
    assert.strictEqual(bytes, 'AB'.repeat(count / 2));
  });

  it('should return an empty string when count is zero', function () {
    const bytes = node_forge.random.generateSync(0);
    assert.strictEqual(bytes, '');
  });

  it('should produce the same deterministic output on consecutive calls', function () {
    const a = node_forge.random.generateSync(16);
    const b = node_forge.random.generateSync(16);
    // Deterministic PRNG always yields the same pattern.
    assert.strictEqual(a, b);
    assert.strictEqual(a, 'AB'.repeat(8));
  });

  // -------------------------------------------------------------------------
  // Specific behavior tests that rely on the deterministic plugin.
  // -------------------------------------------------------------------------
  it('When count is 0 the function should return an empty string without touching the PRNG state.', function () {
    const result = forge.random.generateSync(0);
    assert.strictEqual(result, '');
    // The generated counter should stay at 0.
    assert.strictEqual(forge.random.generated, 0);
  });

  it('Basic path: count = 4 should return "ABAB".', function () {
    const result = forge.random.generateSync(4);
    assert.strictEqual(result, 'ABAB');
  });

  it('Count = 5 should return "ABABA".', function () {
    const result = forge.random.generateSync(5);
    assert.strictEqual(result, 'ABABA');
  });

  it('Force the ctx.generated > 0xFFFFF branch (count = 2 should return "AB").', function () {
    // Pre‑set generated to exceed the 1 MiB threshold.
    forge.random.generated = 0x100000;
    const result = forge.random.generateSync(2);
    assert.strictEqual(result, 'AB');
    // After the call the generated counter should have been reset by _seed().
    assert.strictEqual(forge.random.generated, 2); // two bytes were generated
  });

  it('Negative count should behave like zero and return an empty string.', function () {
    const result = forge.random.generateSync(-5);
    assert.strictEqual(result, '');
    // Ensure the internal state has not been altered.
    assert.strictEqual(forge.random.generated, 0);
  });

  it('String count "3" should be coerced to number and return "ABA".', function () {
    const result = forge.random.generateSync('3');
    assert.strictEqual(result, 'ABA');
  });
});
