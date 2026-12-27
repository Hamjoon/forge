const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.isEven', function () {
  // No global resources to set up, but keep the hooks for future extensions
  before(function () {
    // runs once before all tests
  });

  beforeEach(function () {
    // runs before each test
  });

  afterEach(function () {
    // runs after each test
  });

  after(function () {
    // runs once after all tests
  });

  it('should return true for a positive even number', function () {
    const even = new BigInteger('42', 10); // 42 is even
    assert.strictEqual(even.isEven(), true);
  });

  it('should return false for a positive odd number', function () {
    const odd = new BigInteger('123', 10); // 123 is odd
    assert.strictEqual(odd.isEven(), false);
  });

  it('should return true for zero', function () {
    const zero = BigInteger.ZERO; // constant zero
    assert.strictEqual(zero.isEven(), true);
  });

  it('should return false for a negative odd number', function () {
    const negOne = BigInteger.ONE.negate(); // -1
    assert.strictEqual(negOne.isEven(), false);
  });

  it('should return true for a negative even number', function () {
    const negTwo = new BigInteger('-2', 10);
    assert.strictEqual(negTwo.isEven(), true);
  });

  it('should return true for the JSON‑specified even integer (2)', function () {
    // Use a string representation to avoid the `fromNumber` path that requires a RNG.
    const bi = new BigInteger('2', 10);
    assert.strictEqual(bi.isEven(), true);
  });
});
