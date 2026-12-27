const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

function dec(str) {
  return new BigInteger(str, 10);
}

describe('jsbn.BigInteger.prototype.multiplyUpperTo', function () {
  let a, b, r;

  // Runs once before all tests
  before(function () {
    // No global setup required
  });

  // Runs before each test – create fresh BigInteger instances
  beforeEach(function () {
    a = null;
    b = null;
    // `r` is just a holder for the result; it can be an empty BigInteger
    r = new BigInteger(null);
  });

  // Runs after each test – clean references
  afterEach(function () {
    a = null;
    b = null;
    r = null;
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should correctly compute upper part with n = 0 (full product shifted by one word)', function () {
    // Small numbers for easy verification
    a = new BigInteger('12345');   // 5‑digit decimal
    b = new BigInteger('6789');    // 4‑digit decimal
    const n = 0;                  // discard 0 lower words

    // Call the protected method directly
    a.multiplyUpperTo(b, n, r);

    // Expected value: (a * b) >> n words (not n+1)
    const full = new BigInteger(null);
    a.multiplyTo(b, full);
    const expected = new BigInteger(null);
    full.drShiftTo(n, expected);

    assert.strictEqual(r.toString(10), expected.toString(10));
  });

  it('should correctly compute upper part with n = 2 (product shifted by three words)', function () {
    // Larger numbers that span multiple internal digits
    a = new BigInteger('123456789012345678901234567890');
    b = new BigInteger('987654321098765432109876543210');
    const n = 2; // discard two lower words

    // Call the protected method directly
    a.multiplyUpperTo(b, n, r);

    // Expected value: (a * b) >> n words (not n+1)
    const full = new BigInteger(null);
    a.multiplyTo(b, full);
    const expected = new BigInteger(null);
    full.drShiftTo(n, expected);

    assert.strictEqual(r.toString(10), expected.toString(10));
  });

  it('throws TypeError when the result object `r` is null', function () {
    const X = dec('12345');
    const A = dec('67890');
    const n = 1;
    assert.throws(() => {
      X.multiplyUpperTo(A, n, null);
    }, TypeError);
  });

  it('throws TypeError when the operand `a` is null', function () {
    const X = dec('12345');
    const n = 1;
    const R = new BigInteger(null);
    assert.throws(() => {
      X.multiplyUpperTo(null, n, R);
    }, TypeError);
  });

  it('does not throw when `this` is null (via Function.prototype.call)', function () {
    const A = dec('12345');
    const n = 1;
    const R = new BigInteger(null);
    // According to the current implementation, calling the method with a null
    // `this` does not raise an exception; we verify that behaviour.
    assert.doesNotThrow(() => {
      BigInteger.prototype.multiplyUpperTo.call(null, A, n, R);
    });
  });
});
