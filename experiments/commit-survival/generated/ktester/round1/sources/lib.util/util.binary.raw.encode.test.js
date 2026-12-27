const assert = require('assert');
const node_forge = require('node-forge');

describe('util.binary.raw.encode', function () {
  // No special setup/teardown needed for these pure‑function tests
  before(function () { });
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return an empty string for an empty Uint8Array', function () {
    const empty = new Uint8Array([]);
    const result = node_forge.util.binary.raw.encode(empty);
    assert.strictEqual(result, '');
  });

  it('should correctly encode a small Uint8Array to a binary string', function () {
    // bytes: 0x00, 0xFF, 0x41 ('A')
    const bytes = new Uint8Array([0x00, 0xFF, 0x41]);
    const encoded = node_forge.util.binary.raw.encode(bytes);
    // Verify each character code matches the original byte
    assert.strictEqual(encoded.length, bytes.length);
    for (let i = 0; i < bytes.length; ++i) {
      assert.strictEqual(encoded.charCodeAt(i), bytes[i]);
    }
  });

  it('should be reversible using util.binary.raw.decode', function () {
    const original = new Uint8Array([0x12, 0x34, 0x56, 0x78, 0x9A, 0xBC, 0xDE, 0xF0]);
    const encoded = node_forge.util.binary.raw.encode(original);
    const decoded = node_forge.util.binary.raw.decode(encoded);
    assert.deepStrictEqual(decoded, original);
  });

  it('should handle a moderately large Uint8Array without throwing', function () {
    // 10 000 bytes of incremental values modulo 256
    const length = 10000;
    const large = new Uint8Array(length);
    for (let i = 0; i < length; ++i) {
      large[i] = i & 0xFF;
    }
    const encoded = node_forge.util.binary.raw.encode(large);
    // Spot‑check a few positions
    assert.strictEqual(encoded.charCodeAt(0), 0);
    assert.strictEqual(encoded.charCodeAt(255), 255);
    assert.strictEqual(encoded.charCodeAt(256), 0);
    assert.strictEqual(encoded.charCodeAt(length - 1), (length - 1) & 0xFF);
    // Ensure round‑trip works
    const decoded = node_forge.util.binary.raw.decode(encoded);
    assert.deepStrictEqual(decoded, large);
  });
});
