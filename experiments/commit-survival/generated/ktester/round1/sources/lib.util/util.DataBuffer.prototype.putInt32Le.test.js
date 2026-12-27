const assert = require('assert');
const node_forge = require('node-forge');

const util = node_forge.util;

/**
 * Helper that returns the hex representation of only the bytes that have
 * actually been written to the DataBuffer. `DataBuffer.toHex()` may include
 * the whole internal storage (filled with zeros), so we slice it to the
 * length that the buffer reports.
 *
 * @param {object} buf - An instance of node_forge.util.DataBuffer
 * @returns {string} Hex string of the written portion only
 */
function writtenHex(buf) {
  // each byte corresponds to two hex characters
  return buf.toHex().slice(0, buf.length() * 2);
}

describe('util.DataBuffer.prototype.putInt32Le', function () {
  let buffer;

  before(function () {
    // No global setup needed
  });

  // Fresh DataBuffer for each test
  beforeEach(function () {
    buffer = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    buffer.clear();
  });

  after(function () {
    // No global teardown needed
  });

  it('should write a 32‑bit integer in little‑endian order', function () {
    // 0x12345678 -> bytes 78 56 34 12
    buffer.putInt32Le(0x12345678);
    assert.strictEqual(buffer.length(), 4, 'buffer length should be 4');
    assert.strictEqual(writtenHex(buffer), '78563412', 'hex representation should be little‑endian');
  });

  it('should correctly handle negative 32‑bit integers (two’s complement)', function () {
    // -1 -> 0xFFFFFFFF -> bytes FF FF FF FF
    buffer.putInt32Le(-1);
    assert.strictEqual(buffer.length(), 4, 'buffer length should be 4');
    assert.strictEqual(writtenHex(buffer), 'ffffffff', 'hex representation of -1 should be all 0xFF');
  });

  it('should append successive writes in order', function () {
    // First value: 0x01020304 -> 04 03 02 01
    // Second value: 0xAABBCCDD -> DD CC BB AA
    buffer.putInt32Le(0x01020304);
    buffer.putInt32Le(0xAABBCCDD);
    assert.strictEqual(buffer.length(), 8, 'buffer length should be 8 after two writes');
    assert.strictEqual(writtenHex(buffer), '04030201ddccbbaa', 'hex should reflect both little‑endian values concatenated');
  });

  it('should throw appropriate errors when internal state is corrupted', function () {
    const exceptionCases = [
      {
        description: 'Corrupt write pointer (deleted) → Length becomes NaN',
        corrupt: (buf) => { delete buf.write; },
        expectedError: RangeError
      },
      {
        description: 'Write pointer set to non‑numeric string → Length NaN',
        corrupt: (buf) => { buf.write = 'not-a-number'; },
        expectedError: RangeError
      },
      {
        description: 'Read pointer set to non‑numeric value → Length NaN',
        corrupt: (buf) => { buf.read = { foo: 'bar' }; },
        expectedError: RangeError
      },
      {
        description: 'Internal data set to null → cannot read property setInt32',
        corrupt: (buf) => { buf.data = null; },
        expectedError: TypeError
      }
    ];

    exceptionCases.forEach((tc) => {
      // fresh buffer for each sub‑case
      const corruptedBuf = new util.DataBuffer();
      // apply corruption
      tc.corrupt(corruptedBuf);
      // the operation should throw the expected error type
      assert.throws(
        () => corruptedBuf.putInt32Le(0x12345678),
        tc.expectedError,
        `Expected ${tc.expectedError.name} for case: ${tc.description}`
      );
    });
  });

  it('should correctly write integers in normal and pre‑populated buffers', function () {
    const normalCases = [
      {
        description: 'Write a single 32‑bit integer to an empty buffer',
        setup: () => new util.DataBuffer(),
        value: 0x01020304,
        expectedHex: '04030201',
        expectedLength: 4
      },
      {
        description: 'Append to a buffer that already contains raw bytes "AB"',
        setup: () => {
          const buf = new util.DataBuffer();
          // pre‑populate with ASCII "AB" (0x41 0x42) using putByte to avoid string‑decode issues
          buf.putByte(0x41);
          buf.putByte(0x42);
          return buf;
        },
        value: 0x0A0B0C0D,
        // original bytes 41 42, then little‑endian 0D 0C 0B 0A
        expectedHex: '41420d0c0b0a',
        expectedLength: 6
      }
    ];

    normalCases.forEach((tc) => {
      const buf = tc.setup();
      buf.putInt32Le(tc.value);
      assert.strictEqual(
        buf.length(),
        tc.expectedLength,
        `${tc.description}: buffer length should be ${tc.expectedLength}`
      );
      assert.strictEqual(
        writtenHex(buf),
        tc.expectedHex,
        `${tc.description}: hex representation should match`
      );
    });
  });
});
