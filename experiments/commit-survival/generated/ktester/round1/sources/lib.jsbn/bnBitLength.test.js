const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.bitLength', function () {
  let BigInteger;
  let bn; // instance used in each test

  // Load the constructor once before any tests run
  before(function () {
    // The jsbn module is exported under node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Create a fresh BigInteger instance for every test case
  beforeEach(function () {
    // Initialise with zero; each test will replace it as needed
    bn = new BigInteger('0');
  });

  // Clean up the instance after each test
  afterEach(function () {
    bn = null;
  });

  // -------------------------------------------------------------------------
  // Test cases for the bitLength method
  // -------------------------------------------------------------------------

  it('should return 0 for the value 0', function () {
    bn = new BigInteger('0');
    assert.strictEqual(bn.bitLength(), 0);
  });

  it('should return 1 for the value 1', function () {
    bn = new BigInteger('1');
    assert.strictEqual(bn.bitLength(), 1);
  });

  it('should return 2 for the value 2 (binary 10)', function () {
    bn = new BigInteger('2');
    assert.strictEqual(bn.bitLength(), 2);
  });

  it('should return 2 for the value 3 (binary 11)', function () {
    bn = new BigInteger('3');
    assert.strictEqual(bn.bitLength(), 2);
  });

  it('should return 8 for the value 255 (0xFF)', function () {
    bn = new BigInteger('255');
    assert.strictEqual(bn.bitLength(), 8);
  });

  it('should return 9 for the value 256 (0x100)', function () {
    bn = new BigInteger('256');
    assert.strictEqual(bn.bitLength(), 9);
  });

  it('should correctly handle a large number (2^100)', function () {
    // Build 2^100 by shifting 2 left 100 bits then shifting right once.
    const two = new BigInteger('2');
    const exp = new BigInteger('100');
    const big = two.shiftLeft(exp.intValue()); // 2 << 100 == 2^101
    const twoPow100 = big.shiftRight(1);      // → 2^100
    assert.strictEqual(twoPow100.bitLength(), 101);
  });

  it('should return the same bit length for negative numbers with the same magnitude', function () {
    const pos = new BigInteger('12345');
    const neg = new BigInteger('-12345');
    assert.strictEqual(pos.bitLength(), neg.bitLength());
  });

  it('should correctly handle a large power of two (2^100) using shiftLeft directly', function () {
    const one = new BigInteger('1');
    const twoPow100 = one.shiftLeft(100);
    // 2^100 has a single 1‑bit at position 100 → bitLength = 101
    assert.strictEqual(twoPow100.bitLength(), 101);
  });

  it('should throw TypeError when called without a bound instance', function () {
    const unbound = node_forge.jsbn.BigInteger.prototype.bitLength;
    assert.throws(() => {
      // In strict mode `this` will be undefined, causing a TypeError
      unbound();
    }, TypeError);
  });
});
