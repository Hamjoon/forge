const assert = require('assert');
const node_forge = require('node-forge');

describe('util.text.utf16.encode', function () {
  // No global setup needed for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should encode an empty string to an empty Uint8Array', function () {
    const result = node_forge.util.text.utf16.encode('');
    assert.ok(result instanceof Uint8Array);
    assert.strictEqual(result.length, 0);
  });

  it('should encode a simple ASCII string correctly', function () {
    const result = node_forge.util.text.utf16.encode('AB');
    // Expected little‑endian UTF‑16 bytes: 0x41 0x00 0x42 0x00
    const expected = Uint8Array.from([0x41, 0x00, 0x42, 0x00]);
    assert.deepStrictEqual(result, expected);
  });

  it('should encode non‑ASCII characters correctly', function () {
    const result = node_forge.util.text.utf16.encode('¢'); // U+00A2
    // Expected bytes: 0xA2 0x00
    const expected = Uint8Array.from([0xA2, 0x00]);
    assert.deepStrictEqual(result, expected);
  });

  it('should encode surrogate pairs (e.g., emoji) as two UTF‑16 code units', function () {
    const str = '𝄞'; // U+1D11E, represented as two 16‑bit code units
    const result = node_forge.util.text.utf16.encode(str);
    // High surrogate 0xD834, low surrogate 0xDD1E -> bytes little‑endian
    const expected = Uint8Array.from([0x34, 0xD8, 0x1E, 0xDD]);
    assert.deepStrictEqual(result, expected);
  });

  it('should write into a provided Uint8Array and return the byte count', function () {
    const out = new Uint8Array(10); // larger than needed
    const bytesWritten = node_forge.util.text.utf16.encode('AB', out);
    // Should have written 4 bytes (2 chars * 2 bytes each)
    assert.strictEqual(bytesWritten, 4);
    const expected = Uint8Array.from([0x41, 0x00, 0x42, 0x00, 0, 0, 0, 0, 0, 0]);
    assert.deepStrictEqual(out, expected);
  });

  it('should respect the offset when writing into a provided buffer', function () {
    const out = new Uint8Array(6);
    // pre‑fill with a known pattern
    out.set([0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF]);
    const offset = 2; // offset is interpreted as a count of UTF‑16 code units (i.e., 2 bytes per unit)
    const bytesWritten = node_forge.util.text.utf16.encode('A', out, offset);
    assert.strictEqual(bytesWritten, 2);
    // Because the offset is in code units, writing starts at byte index 4.
    const expected = Uint8Array.from([0xFF, 0xFF, 0xFF, 0xFF, 0x41, 0x00]);
    assert.deepStrictEqual(out, expected);
  });

  // Removed stray parameterized test that referenced an undefined `test` variable.
});
