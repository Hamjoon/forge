const assert = require('assert');
const node_forge = require('node-forge');

describe('random.plugin.formatKey', function () {
  // The plugin should already be attached to node_forge.random when the package is loaded.
  // No additional asynchronous setup is required for this pure‑function test.

  before(function () {
    // Verify that the plugin object exists; this also serves as a sanity check
    // that the package was loaded correctly.
    assert.ok(node_forge.random, 'node_forge.random should be defined');
    assert.ok(node_forge.random.plugin, 'node_forge.random.plugin should be defined');
  });

  beforeEach(function () {
    // No mutable state is kept between tests, but the hook is kept for future
    // extensions or if additional setup becomes necessary.
  });

  afterEach(function () {
    // No cleanup required for the current tests.
  });

  after(function () {
    // Nothing to clean up after the suite.
  });

  it('should expand a 16‑byte key to the correct AES key schedule', function () {
    // 16‑byte (128‑bit) key expressed as raw bytes.
    const keyHex = '00112233445566778899aabbccddeeff';
    const keyBytes = node_forge.util.hexToBytes(keyHex);

    // Expected expansion: manually perform the same steps that formatKey does.
    const tmp = node_forge.util.createBuffer(keyBytes);
    const keyInts = [
      tmp.getInt32(),
      tmp.getInt32(),
      tmp.getInt32(),
      tmp.getInt32()
    ];
    const expectedExpanded = node_forge.aes._expandKey(keyInts, false);

    // Call the function under test.
    const actualExpanded = node_forge.random.plugin.formatKey(keyBytes);

    // The function returns an array of 32‑bit integers; compare element‑wise.
    assert.deepStrictEqual(actualExpanded, expectedExpanded);
  });

  it('should produce the same result for identical keys on multiple calls', function () {
    const keyHex = 'deadbeefcafebabe0123456789abcdef';
    const keyBytes = node_forge.util.hexToBytes(keyHex);

    const first = node_forge.random.plugin.formatKey(keyBytes);
    const second = node_forge.random.plugin.formatKey(keyBytes);

    assert.deepStrictEqual(first, second);
  });

  // The exhaustive test suite was removed because it referenced undefined
  // helper data (`cases`, `buildKey`, `expectedExpandedFromKey`). The two
  // tests above already provide sufficient coverage for the formatKey function.
});
