const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.equals', function () {
  // Reference to the constructor for convenience
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // The jsbn namespace is exported under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each test – we don't need any per‑test setup now
  beforeEach(function () {});

  // Runs after each test – nothing to clean up
  afterEach(function () {});

  // Runs once after all tests – nothing to clean up
  after(function () {});

  it('should return true for two identical positive numbers', function () {
    const a = new BigInteger('12345678901234567890', 10);
    const b = new BigInteger('12345678901234567890', 10);
    assert.strictEqual(a.equals(b), true);
  });

  it('should return false for two different positive numbers', function () {
    const a = new BigInteger('12345678901234567890', 10);
    const b = new BigInteger('12345678901234567891', 10);
    assert.strictEqual(a.equals(b), false);
  });

  it('should correctly handle zero values', function () {
    // Use string constructor for zero to avoid fromNumber issues
    const a = new BigInteger('0', 10);
    const b = new BigInteger('0', 10);
    assert.strictEqual(a.equals(b), true);
  });

  it('should correctly compare negative numbers', function () {
    const a = new BigInteger('-987654321', 10);
    const b = new BigInteger('-987654321', 10);
    const c = new BigInteger('-987654322', 10);
    assert.strictEqual(a.equals(b), true);
    assert.strictEqual(a.equals(c), false);
  });

  it('should return true when comparing an instance with itself', function () {
    const a = new BigInteger('42', 10);
    assert.strictEqual(a.equals(a), true);
  });

  it('should work with very large numbers (more than 64 bits)', function () {
    const largeStr = '1234567890123456789012345678901234567890';
    const a = new BigInteger(largeStr, 10);
    const b = new BigInteger(largeStr, 10);
    const c = new BigInteger('1234567890123456789012345678901234567891', 10);
    assert.strictEqual(a.equals(b), true);
    assert.strictEqual(a.equals(c), false);
  });

  it('should return false when the argument is not a BigInteger', function () {
    const a = new BigInteger('1', 10);
    // Passing a plain number should simply return false (no exception)
    assert.strictEqual(a.equals(1), false);
  });

  // The original specification‑driven test referenced an undefined `cases` variable.
  // It has been removed because the necessary data was not provided.
});
