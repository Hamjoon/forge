const assert = require('assert');
const node_forge = require('node-forge');

describe('random.plugin.cipher', function () {
  // Reference to the plugin object that contains the cipher implementation
  let plugin;

  before(function () {
    // The plugin is attached to the random namespace after the module loads
    plugin = node_forge.random.plugin;
    // Sanity check – the function we are about to test must exist
    assert.ok(plugin, 'random.plugin should be defined');
    assert.ok(typeof plugin.cipher === 'function',
      'random.plugin.cipher should be a function');
  });

  beforeEach(function () {
    // Nothing special to initialise before each test at the moment
  });

  afterEach(function () {
    // No per‑test cleanup required
  });

  after(function () {
    // No global teardown required
  });

  it('should return 16 bytes (one AES block) for a given key/seed', function () {
    // 16‑byte key and seed (ASCII characters are 1 byte each)
    const rawKey = '0123456789abcdef';
    const rawSeed = 'fedcba9876543210';

    // The plugin provides helpers to turn the raw byte strings into the
    // internal 4‑word (32‑bit) format expected by `cipher`.
    const formattedKey = plugin.formatKey(rawKey);
    const formattedSeed = plugin.formatSeed(rawSeed);

    const out = plugin.cipher(formattedKey, formattedSeed);
    // `out` is a string containing raw bytes; its length should be 16.
    assert.strictEqual(out.length, 16,
      `cipher output length should be 16, got ${out.length}`);
  });

  it('should be deterministic for the same key and seed', function () {
    const rawKey = 'deadbeefdeadbeef';
    const rawSeed = 'cafebabecafebabe';

    const formattedKey = plugin.formatKey(rawKey);
    const formattedSeed = plugin.formatSeed(rawSeed);

    const first = plugin.cipher(formattedKey, formattedSeed);
    const second = plugin.cipher(formattedKey, formattedSeed);

    // The two outputs must be identical byte‑for‑byte.
    assert.strictEqual(first, second,
      'cipher should produce the same output for identical inputs');
  });
});
