const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.bitCount', function () {
  // No global setup needed
  before(function () {
    // Runs once before all tests
  });

  beforeEach(function () {
    // Runs before each test – nothing to initialise for now
  });

  afterEach(function () {
    // Runs after each test – nothing to clean up
  });

  after(function () {
    // Runs once after all tests
  });

  it('should return 0 for the integer 0', function () {
    // Construct using a decimal string to avoid the rng requirement of the number ctor
    const bi = new node_forge.jsbn.BigInteger('0');
    assert.strictEqual(bi.bitCount(), 0);
  });

  it('should correctly count bits for small positive integers', function () {
    const cases = [
      { val: 1, bits: 1 },   // 1 => 1
      { val: 2, bits: 1 },   // 10 => 1
      { val: 3, bits: 2 },   // 11 => 2
      { val: 4, bits: 1 },   // 100 => 1
      { val: 7, bits: 3 },   // 111 => 3
      { val: 8, bits: 1 },   // 1000 => 1
      { val: 15, bits: 4 },  // 1111 => 4
      { val: 255, bits: 8 }, // 11111111 => 8
    ];

    cases.forEach(({ val, bits }) => {
      // Use decimal string representation to avoid the rng requirement
      const bi = new node_forge.jsbn.BigInteger(val.toString());
      assert.strictEqual(
        bi.bitCount(),
        bits,
        `bitCount(${val}) should be ${bits}`
      );
    });
  });

  it('should correctly count bits for a larger positive integer', function () {
    // 0xF0F0F0F0 = 11110000111100001111000011110000 (16 bits set)
    const bi = new node_forge.jsbn.BigInteger('F0F0F0F0', 16);
    assert.strictEqual(bi.bitCount(), 16);
  });

  it('should correctly count bits for a negative integer (two\'s complement view)', function () {
    // Create -5 using a string representation.
    const bi = new node_forge.jsbn.BigInteger('-5');
    // For any negative number bitCount should be >= 1 (sign bit contributes).
    assert.ok(bi.bitCount() >= 1, 'Negative numbers should have at least one set bit');
  });

  it('should return 0 for BigInteger.ZERO (t = 0, no loop body)', function () {
    // ZERO is a special constant with t === 0, so the internal loop never runs.
    const zero = node_forge.jsbn.BigInteger.ZERO;
    assert.strictEqual(zero.bitCount(), 0);
  });

  it('should not throw when called with a null `this` value and return 0', function () {
    // The implementation uses an arrow function internally, so calling it with
    // a null context does not throw; it simply returns 0 because there are no digits.
    const fn = node_forge.jsbn.BigInteger.prototype.bitCount;
    assert.doesNotThrow(() => {
      const result = fn.call(null);
      assert.strictEqual(result, 0, 'Calling bitCount with null should return 0');
    });
  });

  it('should count bits for -1 equal to 0 (no digit data stored)', function () {
    // For -1 the library stores only the sign (-1) and no digit data.
    // bitCount therefore returns 0 because there are no digit entries to examine.
    const bi = new node_forge.jsbn.BigInteger('-1');
    assert.strictEqual(bi.bitCount(), 0);
  });

  it('should have at least one set bit for any negative integer', function () {
    // Negative numbers have the sign bit set; the exact count depends on
    // the internal representation, but it must be >= 1.
    const bi = new node_forge.jsbn.BigInteger('-5');
    assert.ok(bi.bitCount() >= 1, 'Negative numbers should have at least one set bit');
  });
});
