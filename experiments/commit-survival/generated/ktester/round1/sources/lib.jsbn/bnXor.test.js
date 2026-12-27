const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.xor', function () {
  // Hold the operands for each test
  let a, b;

  // Runs once before all tests in this suite
  before(function () {
    // No global initialization required for jsbn
  });

  // Runs before each test – create fresh BigInteger instances
  beforeEach(function () {
    // Use decimal string constructor to avoid the random‑number path
    a = new node_forge.jsbn.BigInteger('5', 10); // 0b0101
    b = new node_forge.jsbn.BigInteger('3', 10); // 0b0011
  });

  // Runs after each test – clean up references
  afterEach(function () {
    a = null;
    b = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No teardown needed
  });

  it('should return the correct XOR of two positive integers', function () {
    const result = a.xor(b); // 0b0101 ^ 0b0011 = 0b0110 (6)
    assert.strictEqual(result.toString(10), '6');
  });

  it('should be symmetric: a.xor(b) === b.xor(a)', function () {
    const result1 = a.xor(b);
    const result2 = b.xor(a);
    assert.strictEqual(result1.toString(10), result2.toString(10));
  });

  it('should XOR with zero and return the original value', function () {
    const zero = new node_forge.jsbn.BigInteger('0', 10);
    const result = a.xor(zero);
    assert.strictEqual(result.toString(10), a.toString(10));
  });

  it('should handle XOR of a number with itself resulting in zero', function () {
    const result = a.xor(a);
    assert.strictEqual(result.toString(10), '0');
  });

  // Additional edge‑case tests can be added here if needed.
});
