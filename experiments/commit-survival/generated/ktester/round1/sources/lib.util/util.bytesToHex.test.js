const assert = require('assert');
const node_forge = require('node-forge');

describe('util.bytesToHex', function () {
  // No special global setup is required for these tests
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  /**
   * Helper to create a binary‑encoded string (one byte per character)
   * from an array of byte values. Node's Buffer can be used for the conversion.
   *
   * @param {number[]} bytes – array of numbers in the range 0‑255
   * @returns {string} binary string suitable for util.bytesToHex
   */
  function binaryStringFromBytes(bytes) {
    // Buffer#toString('binary') returns a string where each character's
    // code point corresponds to a byte value.
    return Buffer.from(bytes).toString('binary');
  }

  it('should convert an empty binary string to an empty hex string', function () {
    const emptyBin = '';
    const hex = node_forge.util.bytesToHex(emptyBin);
    assert.strictEqual(hex, '');
  });

  it('should correctly convert a single byte', function () {
    const bin = binaryStringFromBytes([0x0f]); // 0x0f => "0f"
    const hex = node_forge.util.bytesToHex(bin);
    assert.strictEqual(hex, '0f');
  });

  it('should correctly convert multiple bytes with leading zeros', function () {
    const bin = binaryStringFromBytes([0x00, 0x01, 0xab, 0xcd, 0x10, 0xff]);
    const hex = node_forge.util.bytesToHex(bin);
    // Expected: 00 01 ab cd 10 ff → "0001abcd10ff"
    assert.strictEqual(hex, '0001abcd10ff');
  });

  it('should always produce lowercase hexadecimal characters', function () {
    const bin = binaryStringFromBytes([0xDE, 0xAD, 0xBE, 0xEF]);
    const hex = node_forge.util.bytesToHex(bin);
    // toHex uses Number.toString(16) which yields lowercase letters
    assert.strictEqual(hex, 'deadbeef');
  });

  it('should handle the full range of byte values (0‑255)', function () {
    // Create a buffer containing every possible byte value once
    const allBytes = [];
    for (let i = 0; i < 256; ++i) {
      allBytes.push(i);
    }
    const bin = binaryStringFromBytes(allBytes);
    const hex = node_forge.util.bytesToHex(bin);

    // Build the expected hex string manually
    const expected = allBytes
      .map(b => {
        const h = b.toString(16);
        return h.length === 1 ? '0' + h : h;
      })
      .join('');

    assert.strictEqual(hex, expected);
  });
});
