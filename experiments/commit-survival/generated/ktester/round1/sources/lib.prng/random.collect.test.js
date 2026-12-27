const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Minimal PRNG plugin used only for exercising `random.collect`.
 * The plugin supplies the required API surface but does not perform
 * any real cryptographic work – that is unnecessary for testing the
 * collector logic.
 */
function createMockPlugin() {
  return {
    // use Forge's SHA‑256 implementation for the message‑digest API
    md: node_forge.md.sha256,

    // a dummy cipher – returns a single zero byte; the actual value is
    // irrelevant for the `collect` tests because no generation occurs.
    cipher: function (key, seed) {
      return '\0';
    },

    // a no‑op increment function – returns the seed unchanged.
    increment: function (seed) {
      return seed;
    },

    // identity formatters – the PRNG expects the plugin to return a
    // string/byte‑array that can be used directly.
    formatKey: function (bytes) {
      return bytes;
    },
    formatSeed: function (bytes) {
      return bytes;
    }
  };
}

describe('random.collect', function () {
  let ctx; // the PRNG context that will be exercised

  // Runs once before the entire suite
  before(function () {
    // No global initialisation required for Forge.
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh PRNG context with the mock plugin.
    const plugin = createMockPlugin();
    // `node_forge.random.createInstance` is the correct factory method.
    ctx = node_forge.random.createInstance(plugin);
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly drop the reference – helps the garbage collector and
    // ensures no test accidentally re‑uses a stale context.
    ctx = null;
  });

  // Runs once after the entire suite
  after(function () {
    // Nothing to clean up at the suite level.
  });

  it('should distribute bytes cyclically across the 32 pools', function () {
    // The initial pool index is 0 (see PRNG implementation).
    assert.strictEqual(ctx.pool, 0);

    // Collect 64 bytes – this should advance the pool index by 64
    // (wrapping around after reaching 31).
    const bytes = 'a'.repeat(64); // 64 identical bytes
    ctx.collect(bytes);

    // After 64 updates, the pool index should be (0 + 64) % 32 = 0.
    assert.strictEqual(ctx.pool, 0);

    // Collect a non‑multiple of 32 length to verify intermediate state.
    const oddBytes = 'b'.repeat(5);
    ctx.collect(oddBytes);
    // Expected pool index: (0 + 5) % 32 = 5
    assert.strictEqual(ctx.pool, 5);
  });

  it('should correctly update the selected pool with the provided bytes', function () {
    // Collect a known pattern.
    const pattern = 'xyz';
    ctx.collect(pattern);

    // The first byte ('x') should have been fed to pool 0.
    const md = ctx.pools[0];
    const digestBefore = md.digest().getBytes(); // digest of pool 0 after collect

    // Reset the pool to a fresh state and feed only the first byte.
    md.start();
    md.update('x');
    const digestAfter = md.digest().getBytes();

    // The two digests must be identical because the same data was fed.
    assert.strictEqual(digestBefore, digestAfter);
  });

  it('should wrap the pool index correctly after reaching the last pool', function () {
    // Move the pool index close to the end.
    ctx.pool = 30;
    ctx.collect('AB'); // two bytes: pool 30 then 31
    assert.strictEqual(ctx.pool, 0); // after pool 31 it should wrap to 0

    // Collect another byte and ensure it goes to pool 0.
    ctx.collect('C');
    assert.strictEqual(ctx.pool, 1);
  });
});
