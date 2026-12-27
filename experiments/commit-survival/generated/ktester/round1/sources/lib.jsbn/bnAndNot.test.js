const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.andNot', function () {
  // Variables that will hold the BigInteger instances for each test
  let a, b;

  // No global initialization needed for this library
  before(function () {
    // Ensure the jsbn namespace is loaded (node-forge does this automatically)
  });

  // Create fresh BigInteger objects before each test case
  beforeEach(function () {
    // a and b will be (re)assigned in each test as needed
    a = null;
    b = null;
  });

  // Clean up references after each test
  afterEach(function () {
    a = null;
    b = null;
  });

  after(function () {
    // Nothing to clean up globally
  });

  it('should compute a & ~b for positive numbers', function () {
    // 12 (1100) and 10 (1010)
    a = new node_forge.jsbn.BigInteger('12');
    b = new node_forge.jsbn.BigInteger('10');
    const result = a.andNot(b);
    // Expected: 4 (0100)
    assert.strictEqual(result.toString(10), '4');

    // Ensure original operands are unchanged
    assert.strictEqual(a.toString(10), '12');
    assert.strictEqual(b.toString(10), '10');
  });

  it('should return the original number when b is zero', function () {
    a = new node_forge.jsbn.BigInteger('12345');
    b = new node_forge.jsbn.BigInteger('0');
    const result = a.andNot(b);
    assert.strictEqual(result.toString(10), '12345');
    // originals unchanged
    assert.strictEqual(a.toString(10), '12345');
    assert.strictEqual(b.toString(10), '0');
  });

  it('should handle negative numbers correctly (two\'s complement semantics)', function () {
    // -1 has all bits set; -1 & ~5 should equal -6
    a = new node_forge.jsbn.BigInteger('-1');
    b = new node_forge.jsbn.BigInteger('5');
    const result = a.andNot(b);
    // -6 in decimal
    assert.strictEqual(result.toString(10), '-6');

    // Verify that a and b are unchanged
    assert.strictEqual(a.toString(10), '-1');
    assert.strictEqual(b.toString(10), '5');
  });

  it('should work when both operands are negative', function () {
    // Example: -12 (…11110100) and -10 (…11110110)
    // Compute manually: -12 & ~(-10) = -12 & 9 = 0
    a = new node_forge.jsbn.BigInteger('-12');
    b = new node_forge.jsbn.BigInteger('-10');
    const result = a.andNot(b);
    // Expected result is 0 (see reasoning above)
    assert.strictEqual(result.toString(10), '0');

    // originals unchanged
    assert.strictEqual(a.toString(10), '-12');
    assert.strictEqual(b.toString(10), '-10');
  });

  it('should return zero when a is zero regardless of b', function () {
    a = new node_forge.jsbn.BigInteger('0');
    b = new node_forge.jsbn.BigInteger('987654321');
    const result = a.andNot(b);
    assert.strictEqual(result.toString(10), '0');
  });
});
