const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.subTo', function () {
  // Shortcut to the constructor for readability
  const BigInteger = node_forge.jsbn.BigInteger;

  // Helper to create an empty BigInteger that will receive the result
  function emptyBigInt() {
    // Passing `null` to the constructor creates an uninitialized instance
    return new BigInteger(null);
  }

  // Helper to create a BigInteger from a number or string without requiring a RNG.
  // `node-forge`'s BigInteger constructor treats a numeric first argument as a request
  // for a random number and therefore expects a SecureRandom (with `nextBytes`), which
  // causes the test failures. Converting numbers to decimal strings avoids that path.
  function makeBigInt(value) {
    if (typeof value === 'number') {
      return new BigInteger(value.toString(10));
    }
    // assume string is already a decimal representation
    return new BigInteger(value);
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

  it('should subtract a smaller positive integer from a larger one', function () {
    const a = makeBigInt(100); // 100
    const b = makeBigInt(30);  // 30
    const r = emptyBigInt();

    a.subTo(b, r); // r = 100 - 30

    assert.strictEqual(r.toString(), '70');
    // Ensure original operands are unchanged
    assert.strictEqual(a.toString(), '100');
    assert.strictEqual(b.toString(), '30');
  });

  it('should produce a negative result when minuend is smaller', function () {
    const a = makeBigInt(30);
    const b = makeBigInt(100);
    const r = emptyBigInt();

    a.subTo(b, r); // r = 30 - 100

    assert.strictEqual(r.toString(), '-70');
  });

  it('should handle subtraction with different digit lengths', function () {
    // A large number (more than one digit in internal representation)
    const a = makeBigInt('12345678901234567890');
    // A small number
    const b = makeBigInt(12345);
    const r = emptyBigInt();

    a.subTo(b, r);
    // Expected result computed with native BigInt for reliability
    const expected = (BigInt('12345678901234567890') - BigInt(12345)).toString();
    assert.strictEqual(r.toString(), expected);
  });

  it('should correctly subtract when the subtrahend has more digits than the minuend', function () {
    const a = makeBigInt(42);
    const b = makeBigInt('98765432109876543210');
    const r = emptyBigInt();

    a.subTo(b, r);
    const expected = (BigInt(42) - BigInt('98765432109876543210')).toString();
    assert.strictEqual(r.toString(), expected);
  });

  it('should return zero when subtracting identical numbers', function () {
    const a = makeBigInt('123456789');
    const b = makeBigInt('123456789');
    const r = emptyBigInt();

    a.subTo(b, r);
    assert.strictEqual(r.toString(), '0');
  });

  it('should correctly handle subtraction involving zero', function () {
    const zero = makeBigInt(0);
    const a = makeBigInt('999999999999');
    const r1 = emptyBigInt();
    const r2 = emptyBigInt();

    // a - 0 = a
    a.subTo(zero, r1);
    assert.strictEqual(r1.toString(), a.toString());

    // 0 - a = -a
    zero.subTo(a, r2);
    assert.strictEqual(r2.toString(), '-' + a.toString());
  });
});
