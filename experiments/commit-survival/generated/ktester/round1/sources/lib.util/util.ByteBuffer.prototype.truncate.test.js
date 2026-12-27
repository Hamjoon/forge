/* eslint-env mocha */
const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Helper to create a ByteBuffer from a simple ASCII string.
 * @param {string} str
 * @returns {object} ByteBuffer instance
 */
function makeBuffer(str) {
  return new node_forge.util.ByteBuffer(str);
}

describe('util.ByteBuffer.prototype.truncate', function () {
  // -------------------------------------------------------------------------
  // Basic behaviour – truncate keeps the first *count* bytes
  // -------------------------------------------------------------------------
  it('should keep the first `count` bytes and discard the rest', function () {
    const buf = makeBuffer('0123456789ABCDEF'); // 16 bytes
    buf.truncate(4);
    assert.strictEqual(buf.getBytes(), '0123');
    assert.strictEqual(buf.length(), 4);
    // `read` pointer is reset to the start after truncation
    assert.strictEqual(buf.read, 0);
  });

  // -------------------------------------------------------------------------
  // Edge cases – count larger than current length
  // -------------------------------------------------------------------------
  it('should leave the buffer unchanged when count exceeds current length', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(100);
    assert.strictEqual(buf.getBytes(), 'abcd');
    assert.strictEqual(buf.length(), 4);
    assert.strictEqual(buf.isEmpty(), false);
  });

  // -------------------------------------------------------------------------
  // Zero count – buffer becomes empty
  // -------------------------------------------------------------------------
  it('should empty the buffer when count is zero', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(0);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  // -------------------------------------------------------------------------
  // Negative count – treated as invalid and clears the buffer
  // -------------------------------------------------------------------------
  it('should clear the buffer when count is negative', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(-2);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  // -------------------------------------------------------------------------
  // Non‑numeric count – clears the buffer
  // -------------------------------------------------------------------------
  it('should clear the buffer when count is not a number (string)', function () {
    const buf = makeBuffer('abcd');
    buf.truncate('2');
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should clear the buffer when count is undefined', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(); // undefined
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should clear the buffer when count is null', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(null);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  it('should clear the buffer when count is NaN', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(NaN);
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 0);
    assert.strictEqual(buf.isEmpty(), true);
  });

  // -------------------------------------------------------------------------
  // Floating‑point count – gets truncated to an integer
  // -------------------------------------------------------------------------
  it('should treat a floating‑point count as its integer part', function () {
    const buf = makeBuffer('abcd');
    buf.truncate(2.5); // keeps first 2 bytes
    assert.strictEqual(buf.getBytes(), 'ab');
    assert.strictEqual(buf.length(), 2);
  });

  // -------------------------------------------------------------------------
  // Truncate after reading some bytes – read pointer is not reset
  // -------------------------------------------------------------------------
  it('should keep the read pointer after truncation', function () {
    const buf = makeBuffer('0123456789');
    // read first 5 bytes; read pointer moves to 5
    assert.strictEqual(buf.getBytes(5), '01234');
    // truncate to first 3 bytes of the original data
    buf.truncate(3);
    // because the read pointer (5) is now beyond the new length (3),
    // subsequent reads return an empty string
    assert.strictEqual(buf.getBytes(), '');
    assert.strictEqual(buf.length(), 3);
    // read pointer stays where it was
    assert.strictEqual(buf.read, 5);
  });

  // -------------------------------------------------------------------------
  // Chainability – truncate returns the same instance
  // -------------------------------------------------------------------------
  it('should return the buffer instance to allow chaining', function () {
    const buf = makeBuffer('abcde');
    const ret = buf.truncate(2);
    assert.strictEqual(ret, buf);
    assert.strictEqual(buf.getBytes(), 'ab');
  });

  // -------------------------------------------------------------------------
  // Internal corruption – TypeError when data is not a string
  // -------------------------------------------------------------------------
  it('should throw TypeError if internal data is not a string', function () {
    const buf = makeBuffer('abcd');
    // corrupt the internal data representation
    buf.data = null;
    assert.throws(() => {
      buf.truncate(1);
    }, TypeError);
  });
});
