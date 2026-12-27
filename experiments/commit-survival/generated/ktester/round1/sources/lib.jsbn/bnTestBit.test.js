const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.testBit', function () {
  // Instances that will be reused across tests
  let positive, zero, negative;

  beforeEach(function () {
    // Create fresh BigInteger instances before each test.
    // Use string constructors with explicit radix to avoid rng requirements.
    // 5 => binary 101
    positive = new node_forge.jsbn.BigInteger('5', 10);
    // 0 => all bits cleared
    zero = new node_forge.jsbn.BigInteger('0', 10);
    // -1 => all bits set (two's‑complement infinite sign extension)
    negative = new node_forge.jsbn.BigInteger('-1', 10);
  });

  afterEach(function () {
    // Clear references – not strictly necessary but keeps the test tidy
    positive = null;
    zero = null;
    negative = null;
  });

  it('should return true for set bits in a positive number', function () {
    // 5 = 0b101 → bits 0 and 2 are set
    assert.strictEqual(positive.testBit(0), true, 'bit 0 should be set');
    assert.strictEqual(positive.testBit(2), true, 'bit 2 should be set');
  });

  it('should return false for cleared bits in a positive number', function () {
    // 5 = 0b101 → bit 1 is not set
    assert.strictEqual(positive.testBit(1), false, 'bit 1 should be cleared');
    // Bits beyond the most‑significant digit should also be cleared
    assert.strictEqual(positive.testBit(10), false, 'bit 10 should be cleared');
  });

  it('should treat zero as having no bits set', function () {
    for (let i = 0; i < 5; ++i) {
      assert.strictEqual(zero.testBit(i), false, `zero: bit ${i} should be cleared`);
    }
  });

  it('should return true for all bits in a negative number (sign extension)', function () {
    // -1 has sign -1, so any bit beyond the stored digits is considered set
    assert.strictEqual(negative.testBit(0), true, 'negative: bit 0 should be set');
    assert.strictEqual(negative.testBit(31), true, 'negative: bit 31 should be set');
    assert.strictEqual(negative.testBit(1000), true, 'negative: bit 1000 should be set');
  });

  it('should correctly handle large positive numbers created from a binary string', function () {
    // Create a big integer from a binary string: 0b1000000000000000000000001 (2^24 + 1)
    const binStr = '1000000000000000000000001';
    const big = new node_forge.jsbn.BigInteger(binStr, 2);
    // Bits 0 and 24 are set, all others up to 24 are cleared
    assert.strictEqual(big.testBit(0), true, 'big: bit 0 should be set');
    assert.strictEqual(big.testBit(24), true, 'big: bit 24 should be set');
    for (let i = 1; i < 24; ++i) {
      assert.strictEqual(big.testBit(i), false, `big: bit ${i} should be cleared`);
    }
    // Bit beyond the most‑significant digit should be cleared for a positive number
    assert.strictEqual(big.testBit(30), false, 'big: bit 30 should be cleared');
  });
});
