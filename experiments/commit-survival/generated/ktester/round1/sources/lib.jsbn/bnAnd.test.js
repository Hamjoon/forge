const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.and', function () {
  // Helper to create a BigInteger from a decimal string
  function BI(val) {
    return new node_forge.jsbn.BigInteger(String(val));
  }

  before(function () {
    // No global setup required for these tests
  });

  beforeEach(function () {
    // No per‑test setup required
  });

  afterEach(function () {
    // No per‑test teardown required
  });

  after(function () {
    // No global teardown required
  });

  it('should perform bitwise AND on two positive numbers', function () {
    const a = BI(12); // 1100₂
    const b = BI(10); // 1010₂
    const result = a.and(b);
    assert.strictEqual(result.toString(10), '8'); // 1000₂
    // Ensure a new instance is returned
    assert.notStrictEqual(result, a);
    assert.notStrictEqual(result, b);
  });

  it('should return zero when ANDed with zero', function () {
    const a = BI(12345);
    const zero = node_forge.jsbn.BigInteger.ZERO;
    const result = a.and(zero);
    assert.strictEqual(result.toString(10), '0');
  });

  it('should return the other operand when ANDed with -1 (all bits set)', function () {
    const minusOne = BI(-1);
    const a = BI(987654321);
    const result = a.and(minusOne);
    assert.strictEqual(result.toString(10), a.toString(10));
  });

  it('should produce zero when operands have no overlapping bits', function () {
    const a = BI(0b1010); // 10
    const b = BI(0b0101); // 5
    const result = a.and(b);
    assert.strictEqual(result.toString(10), '0');
  });
});
