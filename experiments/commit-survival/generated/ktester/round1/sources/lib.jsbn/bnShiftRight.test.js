const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.shiftRight', function () {
  let BigInteger;
  let instance;

  // Runs once before the whole suite
  before(function () {
    // Grab the constructor from the exported namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each test case
  beforeEach(function () {
    // Fresh BigInteger for each test (decimal 100)
    instance = new BigInteger('100', 10);
  });

  // Runs after each test case
  afterEach(function () {
    // Release the reference – not strictly required but keeps the pattern clear
    instance = null;
  });

  // Runs once after the whole suite
  after(function () {
    BigInteger = null;
  });

  it('should shift right by 1 bit (divide by 2)', function () {
    const shifted = instance.shiftRight(1);
    const expected = new BigInteger('50', 10); // 100 / 2 = 50
    assert.strictEqual(shifted.compareTo(expected), 0);
  });

  it('should shift right by multiple bits', function () {
    const shifted = instance.shiftRight(3);
    const expected = new BigInteger('12', 10); // 100 / 8 = 12 (integer division)
    assert.strictEqual(shifted.compareTo(expected), 0);
  });

  it('should return the same value when shifting by 0', function () {
    const shifted = instance.shiftRight(0);
    assert.strictEqual(shifted.compareTo(instance), 0);
  });

  it('should handle shifting larger than the bit length (result zero)', function () {
    const shifted = instance.shiftRight(10); // 2^10 > 100
    const expected = new BigInteger('0', 10);
    assert.strictEqual(shifted.compareTo(expected), 0);
  });
});
