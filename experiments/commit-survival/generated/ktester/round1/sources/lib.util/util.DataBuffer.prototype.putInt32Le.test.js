const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper that removes any trailing zero‑bytes that the DataBuffer may
 * expose via `toHex()`. The `node-forge` implementation pads the internal
 * buffer with zeros, so we only compare the bytes that were actually
 * written.
 *
 * @param {string} hex - Hex string returned by `buf.toHex()`.
 * @returns {string} Hex string without trailing zeros.
 */
function trimTrailingZeros(hex) {
  // Remove groups of two zero characters (one zero byte) from the end.
  return hex.replace(/(?:00)+$/g, '');
}

describe('util.DataBuffer.prototype.putInt32Le', function () {
  // the buffer instance used in each test
  let buf;

  before(function () {
    // nothing special to do before the whole suite runs
  });

  beforeEach(function () {
    // create a fresh DataBuffer before each test
    buf = new node_forge.util.DataBuffer();
  });

  afterEach(function () {
    // ensure the buffer is cleared after each test (good practice)
    if (buf && typeof buf.clear === 'function') {
      buf.clear();
    }
  });

  after(function () {
    // nothing special to clean up after the suite
  });

  it('should write a 32‑bit integer in little‑endian order', function () {
    // 0x01020304 => bytes 04 03 02 01
    buf.putInt32Le(0x01020304);
    const hex = trimTrailingZeros(buf.toHex());
    assert.strictEqual(hex, '04030201');
  });

  it('should correctly handle negative numbers (two\'s complement)', function () {
    // -1 => 0xffffffff => bytes ff ff ff ff
    buf.putInt32Le(-1);
    const hex = trimTrailingZeros(buf.toHex());
    assert.strictEqual(hex, 'ffffffff');
  });

  it('should return the buffer itself to allow chaining', function () {
    const ret = buf.putInt32Le(0x11223344);
    assert.strictEqual(ret, buf, 'Method should return the same buffer instance');
  });

  it('should concatenate multiple little‑endian writes', function () {
    buf.putInt32Le(0x0a0b0c0d); // d c b a
    buf.putInt32Le(0x01020304); // 04 03 02 01
    const hex = trimTrailingZeros(buf.toHex());
    // expected order: d c b a 04 03 02 01
    assert.strictEqual(hex, '0d0c0b0a04030201');
  });

  it('should correctly write zero', function () {
    buf.putInt32Le(0);
    const hex = trimTrailingZeros(buf.toHex());
    assert.strictEqual(hex, '00000000');
  });
});
