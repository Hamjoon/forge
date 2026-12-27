const assert = require('assert');
const node_forge = require('node-forge');

// The internal digit base used by jsbn (2^28). It is not exported, so we define it here
// to be able to compute the expected values used in the original test suite.
const DV = 1 << 28; // 268435456

describe('jsbn.BigInteger.prototype.dMultiply', function () {
  // Holds the BigInteger instance used in each test
  let bi;

  // Runs once before all tests in this suite
  before(function () {
    // No global initialization required for jsbn
  });

  // Runs before each test – create a fresh BigInteger instance
  beforeEach(function () {
    // Initialise with a known decimal value
    bi = new node_forge.jsbn.BigInteger('12345678901234567890', 10);
  });

  // Runs after each test – clean up the reference
  afterEach(function () {
    bi = null;
  });

  // Runs once after all tests in this suite
  after(function () {
    // No global teardown required
  });

  it('should correctly multiply the integer by a small factor', function () {
    // Clone the original value for later comparison
    const original = bi.clone();

    // Multiply by a small integer using the protected method
    bi.dMultiply(5);

    // Expected result using the public multiply method
    const expected = original.multiply(new node_forge.jsbn.BigInteger('5'));

    // Verify that the internal representation matches the expected value
    assert.strictEqual(
      bi.toString(),
      expected.toString(),
      `Expected ${expected.toString()}, but got ${bi.toString()}`
    );
  });

  it('should handle multiplication by zero resulting in zero', function () {
    bi.dMultiply(0);
    assert.strictEqual(
      bi.compareTo(node_forge.jsbn.BigInteger.ZERO),
      0,
      'Multiplying by zero should yield BigInteger.ZERO'
    );
  });

  it('should correctly multiply by one (no change)', function () {
    const before = bi.clone();
    bi.dMultiply(1);
    assert.strictEqual(
      bi.compareTo(before),
      0,
      'Multiplying by one should leave the value unchanged'
    );
  });

  it('bnpDMultiply – zero * 1 stays zero', function () {
    bi = new node_forge.jsbn.BigInteger('0', 10);
    bi.dMultiply(1);
    assert.strictEqual(bi.toString(), '0');
  });

  it('bnpDMultiply – 5 * 2 = 10', function () {
    bi = new node_forge.jsbn.BigInteger('5', 10);
    bi.dMultiply(2);
    assert.strictEqual(bi.toString(), '10');
  });

  it('bnpDMultiply – zero * 5 stays zero', function () {
    bi = new node_forge.jsbn.BigInteger('0', 10);
    bi.dMultiply(5);
    assert.strictEqual(bi.toString(), '0');
  });

  it('bnpDMultiply – (DV‑1) * 2 = 536870910', function () {
    bi = new node_forge.jsbn.BigInteger((DV - 1).toString(), 10);
    bi.dMultiply(2);
    assert.strictEqual(bi.toString(), '536870910');
  });

  it('bnpDMultiply – (DV+5) * 3 = 805306383', function () {
    bi = new node_forge.jsbn.BigInteger((DV + 5).toString(), 10);
    bi.dMultiply(3);
    assert.strictEqual(bi.toString(), '805306383');
  });

  it('bnpDMultiply – 987654321 * 1 = 987654321', function () {
    bi = new node_forge.jsbn.BigInteger('987654321', 10);
    bi.dMultiply(1);
    assert.strictEqual(bi.toString(), '987654321');
  });

  it('bnpDMultiply – 1 * (DV‑1) = 268435455', function () {
    bi = new node_forge.jsbn.BigInteger('1', 10);
    bi.dMultiply(DV - 1);
    assert.strictEqual(bi.toString(), (DV - 1).toString());
  });

  it('bnpDMultiply – 1 * DV = 268435456', function () {
    bi = new node_forge.jsbn.BigInteger('1', 10);
    bi.dMultiply(DV);
    assert.strictEqual(bi.toString(), DV.toString());
  });

  it('bnpDMultiply – 123456789 * 123456789 = 15241578750190521', function () {
    const val = 123456789;
    bi = new node_forge.jsbn.BigInteger(val.toString(), 10);
    bi.dMultiply(val);
    assert.strictEqual(bi.toString(), '15241578750190521');
  });

  it('bnpDMultiply – calling on a non‑BigInteger should throw TypeError', function () {
    const notABigInt = {}; // missing .am etc.
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.dMultiply.call(notABigInt, 2);
    }, TypeError);
  });

  it('bnpDMultiply – calling with this = null should throw TypeError', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.dMultiply.call(null, 3);
    }, TypeError);
  });

  it('bnpDMultiply – calling with undefined this should throw TypeError', function () {
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.dMultiply.call(undefined, 1);
    }, TypeError);
  });

  it('bnpDMultiply – non‑numeric factor ("invalid") results in zero state', function () {
    bi = new node_forge.jsbn.BigInteger('7', 10);
    // Should not throw; jsbn treats non‑numeric factor as 0
    bi.dMultiply('invalid');
    const result = bi.toString();
    assert.strictEqual(result, '0', `Expected result to be "0", got ${result}`);
  });

  it('bnpDMultiply – null factor leads to zero state', function () {
    bi = new node_forge.jsbn.BigInteger('7', 10);
    // Should not throw; null is coerced to 0
    bi.dMultiply(null);
    const result = bi.toString();
    assert.strictEqual(result, '0', `Expected result to be "0", got ${result}`);
  });
});
