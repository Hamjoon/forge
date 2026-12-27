const assert = require('assert');
const node_forge = require('node-forge');

// Direct reference to the prototype method we are testing
const toByteArray = node_forge.jsbn.BigInteger.prototype.toByteArray;

/**
 * Helper that creates a jsbn.BigInteger instance.
 *
 * The jsbn constructor accepts (value, radix). When `radix` is omitted and the
 * value is a number we must pass the number as a string because the original
 * implementation expects a string (or an array when a radix is supplied).
 *
 * For the cases where a radix **is** supplied (e.g. creating from a raw byte
 * array) we forward the arguments unchanged.
 */
function bigIntFrom(value, radix) {
  // If a radix is supplied we are dealing with an array or a string
  // representation that the library can handle directly.
  if (typeof radix !== 'undefined') {
    return new node_forge.jsbn.BigInteger(value, radix);
  }

  // No radix – the caller passed a JavaScript number (positive or negative).
  // Convert it to a base‑10 string before handing it to jsbn.
  return new node_forge.jsbn.BigInteger(value.toString(10), 10);
}

describe('jsbn.BigInteger.prototype.toByteArray', function () {
  // -------------------------------------------------------------------------
  // Positive / negative value round‑trip tests (real BigInteger instances)
  // -------------------------------------------------------------------------

  it('should return [0] for zero', function () {
    const bi = bigIntFrom(0);
    const arr = bi.toByteArray();
    assert.deepStrictEqual(arr, [0]);
  });

  it('should return [-1] for -1 (single sign byte)', function () {
    const bi = bigIntFrom(-1);
    const arr = bi.toByteArray();
    assert.deepStrictEqual(arr, [-1]);
  });

  it('should correctly encode a positive value that fits in one byte (255)', function () {
    const bi = bigIntFrom(255);
    const arr = bi.toByteArray();
    // 0xFF as a signed byte is -1; a leading 0 sign byte is added.
    assert.deepStrictEqual(arr, [0, -1]);
  });

  it('should correctly encode a negative value that fits in one byte (-255)', function () {
    const bi = bigIntFrom(-255);
    const arr = bi.toByteArray();
    // Two’s‑complement representation: sign byte -1, magnitude byte 1.
    assert.deepStrictEqual(arr, [-1, 1]);
  });

  it('should round‑trip a raw byte array through the constructor and toByteArray', function () {
    const original = [0x01, 0x02, 0xFF, 0x80];
    const bi = bigIntFrom(original, 256);
    const roundTrip = bi.toByteArray();

    // The library returns the exact byte representation (no extra sign byte).
    assert.deepStrictEqual(roundTrip, original);
  });

  it('should handle multi‑byte positive numbers correctly', function () {
    // 0x123456 = 1193046 decimal
    const bi = bigIntFrom(0x123456);
    const arr = bi.toByteArray();

    // Expected: magnitude bytes only (no leading zero sign byte).
    assert.deepStrictEqual(arr, [0x12, 0x34, 0x56]);
  });

  it('should handle multi‑byte negative numbers correctly', function () {
    // -0x123456
    const bi = bigIntFrom(-0x123456);
    const arr = bi.toByteArray();

    // Two’s‑complement of 0x123456 in three bytes.
    assert.deepStrictEqual(arr, [-19, -53, -86]);
  });

  it('should add a leading zero sign byte when the high‑order byte has its sign bit set (128)', function () {
    const bi = bigIntFrom(128);
    const arr = bi.toByteArray();
    // 0x80 has the sign bit set, so a leading 0 is added.
    assert.deepStrictEqual(arr, [0, -128]);
  });

  it('should correctly encode a positive multi‑digit number (0x40000005)', function () {
    const bi = bigIntFrom(1073741829); // 0x40000005
    const arr = bi.toByteArray();
    // Full 4‑byte representation without an extra leading zero.
    assert.deepStrictEqual(arr, [64, 0, 0, 5]);
  });

  it('should correctly encode a negative single‑digit number with high bits set (-0x08000000)', function () {
    const bi = bigIntFrom(-134217728); // -0x08000000
    const arr = bi.toByteArray();
    // Two’s‑complement representation (4 bytes).
    assert.deepStrictEqual(arr, [-128, 0, 0, 0]);
  });

  it('should correctly encode a negative multi‑digit number (-(0x40000005))', function () {
    const bi = bigIntFrom(-1073741829); // -(0x40000005)
    const arr = bi.toByteArray();
    // Two’s‑complement of 0x40000005 in four bytes.
    assert.deepStrictEqual(arr, [-65, -1, -1, -5]);
  });
});
