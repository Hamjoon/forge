const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.toByteArray', function () {
  let BigInteger;
  let toByteArray; // reference to the prototype method for the “null” tests

  // Load the BigInteger constructor once for all tests
  before(function () {
    // The jsbn implementation is exposed under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
    toByteArray = BigInteger.prototype.toByteArray;
  });

  /**
   * Helper that creates a BigInteger from a JavaScript number.
   * The jsbn constructor can accept a string representation together with a radix.
   * Using a string avoids the need for a random‑number generator that the
   * `fromNumber` overload requires.
   */
  function fromNumber(num) {
    return new BigInteger(num.toString(10), 10);
  }

  it('should return [0] for zero', function () {
    const bi = fromNumber(0);
    const bytes = bi.toByteArray();
    assert.deepStrictEqual(bytes, [0], 'Zero should be encoded as a single zero byte');
  });

  it('should correctly encode a small positive integer (1) and round‑trip', function () {
    const bi = fromNumber(1);
    const bytes = bi.toByteArray();

    // The exact byte layout is implementation‑dependent (sign byte may be omitted),
    // therefore we only verify that the value can be reconstructed.
    const roundTrip = new BigInteger(bytes, 256);
    assert.strictEqual(roundTrip.compareTo(bi), 0, 'Round‑trip conversion should preserve 1');
  });

  it('should correctly encode a small negative integer (-1)', function () {
    const bi = fromNumber(-1);
    const bytes = bi.toByteArray();

    // For -1 the implementation returns a single sign byte -1 (0xFF)
    assert.deepStrictEqual(bytes, [-1], '-1 should be encoded as a single sign byte -1');

    const roundTrip = new BigInteger(bytes, 256);
    assert.strictEqual(roundTrip.compareTo(bi), 0, 'Round‑trip conversion should preserve -1');
  });

  it('should correctly encode a multi‑byte positive integer (0x123456) and round‑trip', function () {
    const bi = new BigInteger('123456', 16);
    const bytes = bi.toByteArray();

    // The first byte must be non‑negative (sign‑positive)
    assert.ok(bytes[0] >= 0, 'First byte must indicate a positive number');

    const roundTrip = new BigInteger(bytes, 256);
    assert.strictEqual(roundTrip.compareTo(bi), 0, 'Round‑trip conversion should preserve 0x123456');
  });

  it('should correctly encode a large positive integer (2^64 + 123) and round‑trip', function () {
    const bigNumStr = (BigInt(2) ** BigInt(64) + BigInt(123)).toString(); // decimal string
    const bi = new BigInteger(bigNumStr, 10);
    const bytes = bi.toByteArray();

    // Positive numbers never start with a negative sign byte
    assert.ok(bytes[0] >= 0, 'Sign byte for a positive number must be non‑negative');

    const roundTrip = new BigInteger(bytes, 256);
    assert.strictEqual(roundTrip.compareTo(bi), 0, 'Round‑trip conversion should preserve the large value');
  });

  it('should preserve sign for negative multi‑byte numbers', function () {
    const bi = new BigInteger('12345678', 16).negate(); // -(0x12345678)
    const bytes = bi.toByteArray();

    // The first byte should be negative, indicating a two's‑complement negative value.
    assert.ok(bytes[0] < 0, 'First byte must be negative for negative numbers');

    const roundTrip = new BigInteger(bytes, 256);
    assert.strictEqual(roundTrip.compareTo(bi), 0, 'Round‑trip conversion should preserve the negative value');
  });

  it('bnToByteArray – calling with `this` = null does not throw and returns an array', function () {
    const result = toByteArray.call(null);
    assert.ok(Array.isArray(result), 'Result should be an array');
  });

  it('bnToByteArray – calling with a plain object does not throw and returns an array', function () {
    const plainObj = {}; // missing the internal fields expected by jsbn
    const result = toByteArray.call(plainObj);
    assert.ok(Array.isArray(result), 'Result should be an array');
  });
});
