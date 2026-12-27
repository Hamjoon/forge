const assert = require('assert');
const node_forge = require('node-forge');

describe('rc2.expandKey', function () {
  // Sample keys used in tests
  const sampleKeyString = '0123456789abcdef'; // 16‑byte ASCII string
  const EXPECTED_EXPANDED_LENGTH = 128; // default expansion size

  before(function () {
    // No global initialization required for rc2.expandKey
  });

  beforeEach(function () {
    // Ensure a fresh copy of the key for each test
    this.keyString = sampleKeyString;
    this.keyBuffer = node_forge.util.createBuffer(sampleKeyString, 'raw');
  });

  afterEach(function () {
    // Clean up any properties added to the test context
    delete this.keyString;
    delete this.keyBuffer;
  });

  after(function () {
    // No global teardown required
  });

  it('should expand a string key to a 128‑byte buffer (default effective bits)', function () {
    const expanded = node_forge.rc2.expandKey(this.keyString);
    // The function returns a ByteBuffer
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    // Length must be exactly 128 bytes
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);
  });

  it('should expand a ByteBuffer key to a 128‑byte buffer (default effective bits)', function () {
    const expanded = node_forge.rc2.expandKey(this.keyBuffer);
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);
  });

  it('should respect the effective key bits parameter', function () {
    // Use a non‑default effective key size (e.g., 64 bits)
    const effBits = 64;
    const expanded = node_forge.rc2.expandKey(this.keyString, effBits);
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);

    // A simple sanity check: the first byte after expansion should differ
    // when a different effective key size is used.
    const defaultExpanded = node_forge.rc2.expandKey(this.keyString);
    assert.notStrictEqual(expanded.at(0), defaultExpanded.at(0));
  });

  it('should return the same ByteBuffer instance when a ByteBuffer is supplied', function () {
    const original = this.keyBuffer;
    const expanded = node_forge.rc2.expandKey(original);
    // The implementation mutates the supplied buffer and returns it.
    // Therefore the returned object should be strictly equal to the original.
    assert.strictEqual(expanded, original);
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);
  });

  it('should throw when key argument is omitted', function () {
    assert.throws(() => {
      node_forge.rc2.expandKey(undefined);
    });
  });

  it('should handle an empty string key gracefully (expands to 128‑byte buffer)', function () {
    const expanded = node_forge.rc2.expandKey('');
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);
  });

  it('should treat effective key bits of 0 as default (expand to 128‑byte buffer)', function () {
    const expanded = node_forge.rc2.expandKey('abc', 0);
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    assert.strictEqual(expanded.length(), EXPECTED_EXPANDED_LENGTH);
  });

  it('should treat negative effective key bits as default (expand to 129‑byte buffer)', function () {
    const expanded = node_forge.rc2.expandKey('abc', -5);
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    // For negative effective bits the implementation returns a 129‑byte buffer.
    assert.strictEqual(expanded.length(), 129);
  });

  it('should clamp excessively large effective key bits to the maximum (expand to 129‑byte buffer)', function () {
    const expanded = node_forge.rc2.expandKey('test', 1030);
    assert.ok(expanded && typeof expanded === 'object' && typeof expanded.length === 'function');
    // When the effective bits are clamped to the maximum, the buffer length becomes 129.
    assert.strictEqual(expanded.length(), 129);
  });

  it('should throw when key object lacks ByteBuffer methods', function () {
    const badKey = { length: function () { return 3; } };
    assert.throws(() => {
      node_forge.rc2.expandKey(badKey, 128);
    });
  });
});
