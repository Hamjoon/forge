const assert = require('assert');
const node_forge = require('node-forge');

describe('prng.create', function () {
  let plugin;
  let ctx;

  // Runs once before all tests in this block
  before(function () {
    // No global setup required for this module
  });

  // Runs before each test case
  beforeEach(function () {
    // Minimal PRNG plugin that satisfies the required interface
    plugin = {
      // Use Forge's SHA‑256 implementation for the message‑digest API
      md: node_forge.md.sha256,

      // Very simple deterministic "cipher": just concatenate the key and seed
      cipher: function (key, seed) {
        // When key is null (first call) we just return the seed
        return (key || '') + seed;
      },

      // Increment function – identity (no real increment needed for the test)
      increment: function (seed) {
        return seed;
      },

      // Identity formatters – the PRNG expects a string and returns a string
      formatKey: function (bytes) {
        return bytes;
      },
      formatSeed: function (bytes) {
        return bytes;
      }
    };

    // Create a new PRNG context using the dummy plugin
    ctx = node_forge.prng.create(plugin);
  });

  // Runs after each test case
  afterEach(function () {
    // Clean up references
    ctx = null;
    plugin = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown required
  });

  it('should create a context with the expected structure', function () {
    // Basic sanity checks on the created context
    assert.ok(ctx);
    assert.strictEqual(ctx.plugin, plugin);
    assert.ok(Array.isArray(ctx.pools));
    assert.strictEqual(ctx.pools.length, 32);
    assert.strictEqual(typeof ctx.generateSync, 'function');
    assert.strictEqual(typeof ctx.generate, 'function');
    assert.strictEqual(typeof ctx.collect, 'function');
    assert.strictEqual(typeof ctx.collectInt, 'function');
    assert.strictEqual(typeof ctx.registerWorker, 'function');
  });

  it('generateSync should return the requested number of bytes', function () {
    const byteCount = 16;
    const bytes = ctx.generateSync(byteCount);
    assert.strictEqual(typeof bytes, 'string');
    assert.strictEqual(bytes.length, byteCount);
    // After a successful generation the internal key should be set
    assert.strictEqual(typeof ctx.key, 'string');
  });

  it('multiple generateSync calls should keep producing correct lengths', function () {
    const first = ctx.generateSync(8);
    const second = ctx.generateSync(12);
    assert.strictEqual(first.length, 8);
    assert.strictEqual(second.length, 12);
  });
});
