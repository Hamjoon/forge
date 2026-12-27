const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.fromInt', function () {
  // The BigInteger instance that will be used in each test
  let bi;

  // Runs once before the whole suite
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh BigInteger instance for isolation
    bi = new node_forge.jsbn.BigInteger();
  });

  // Runs after each individual test
  afterEach(function () {
    // Explicitly drop the reference (helps GC in long test runs)
    bi = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No global teardown required
  });

  it('should correctly represent a positive integer', function () {
    bi.fromInt(12345);
    assert.strictEqual(bi.toString(10), '12345');
  });

  it('should correctly represent zero', function () {
    bi.fromInt(0);
    assert.strictEqual(bi.toString(10), '0');
  });

  it('should correctly represent a negative integer', function () {
    bi.fromInt(-9876);
    assert.strictEqual(bi.toString(10), '-9876');
  });

  it('should correctly represent -1 (edge case where t becomes 0)', function () {
    bi.fromInt(-1);
    // The internal representation has t = 0 but the value is still -1
    assert.strictEqual(bi.toString(10), '-1');
  });

  it('should correctly represent the maximum positive value that fits in one digit (DV‑1)', function () {
    // dbits is 28 for the Node environment, so DV = 1 << 28 = 268435456
    const maxOneDigit = (1 << 28) - 1; // 268435455
    bi.fromInt(maxOneDigit);
    assert.strictEqual(bi.toString(10), maxOneDigit.toString());
  });

  it('should reset the instance when called multiple times', function () {
    bi.fromInt(123);
    assert.strictEqual(bi.toString(10), '123');

    // Re‑use the same instance with a different value
    bi.fromInt(-456);
    assert.strictEqual(bi.toString(10), '-456');
  });

  // Removed erroneous placeholder test that referenced undefined variables.

  it('throws TypeError when x is a Symbol', function () {
    assert.throws(() => bi.fromInt(Symbol()), TypeError);
  });

  it('throws TypeError when x is a BigInt', function () {
    assert.throws(() => bi.fromInt(BigInt(10)), TypeError);
  });

  it('propagates errors thrown by valueOf()', function () {
    const obj = {
      valueOf() {
        throw new Error('value error');
      }
    };
    assert.throws(() => bi.fromInt(obj), /value error/);
  });

  it('throws TypeError when called with an undefined this value', function () {
    // Calling the method without a proper receiver should fail when it
    // tries to assign to `this.t`.
    assert.throws(() => {
      node_forge.jsbn.BigInteger.prototype.fromInt.call(undefined, 42);
    }, TypeError);
  });
});
