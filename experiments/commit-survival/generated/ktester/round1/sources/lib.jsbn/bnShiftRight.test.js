const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.shiftRight', function () {
  // Shortcut to the constructor for readability
  let BigInteger;

  before(function () {
    // Exported by node-forge as `jsbn.BigInteger`
    BigInteger = node_forge.jsbn.BigInteger;
  });

  /**
   * Helper that creates a BigInteger from a JavaScript Number or string
   * and returns its decimal string representation.
   */
  function shiftRight(value, bits) {
    const bi = new BigInteger(value);
    const shifted = bi.shiftRight(bits);
    return shifted.toString(10);
  }

  it('should return the same value when shifting by 0 bits', function () {
    assert.strictEqual(shiftRight('12345678901234567890', 0), '12345678901234567890');
    assert.strictEqual(shiftRight('-9876543210987654321', 0), '-9876543210987654321');
  });

  it('should correctly shift positive numbers to the right', function () {
    // 2^20 = 1048576; shifting right by 4 bits => 2^16 = 65536
    assert.strictEqual(shiftRight('1048576', 4), '65536');

    // 1024 >> 2 = 256
    assert.strictEqual(shiftRight('1024', 2), '256');

    // 5 >> 10 = 0 (shift beyond bit length)
    assert.strictEqual(shiftRight('5', 10), '0');
  });

  it('should correctly shift negative numbers to the right (arithmetic shift)', function () {
    // -1024 >> 2 = -256
    assert.strictEqual(shiftRight('-1024', 2), '-256');

    // -5 >> 1 = -3 (since -5 = ...11111011, arithmetic shift yields ...11111101 = -3)
    assert.strictEqual(shiftRight('-5', 1), '-3');

    // -1 >> 10 = -1 (sign bit stays set)
    assert.strictEqual(shiftRight('-1', 10), '-1');
  });

  it('should handle large numbers without loss of precision', function () {
    // 2^100 = 1267650600228229401496703205376
    const twoPow100 = '1267650600228229401496703205376';
    // shifting right by 50 bits => 2^50
    const expected = '1125899906842624';
    assert.strictEqual(shiftRight(twoPow100, 50), expected);
  });
});
