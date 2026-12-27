const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.not', function () {
  // Reference to the jsbn namespace for convenience
  let jsbn;

  before(function () {
    // Load the jsbn module from node-forge once for the whole suite
    jsbn = node_forge.jsbn;
  });

  it('should return -1 when called on ZERO', function () {
    const zero = jsbn.BigInteger.ZERO;               // 0
    const notZero = zero.not();                       // ~0  →  -1
    const expected = jsbn.BigInteger.ONE.negate();   // -1
    assert.ok(notZero.equals(expected), 'ZERO.not() should equal -1');
  });

  it('should return -2 when called on ONE', function () {
    const one = jsbn.BigInteger.ONE;                 // 1
    const notOne = one.not();                         // ~1  →  -2
    const expected = new jsbn.BigInteger('-2', 10);
    assert.ok(notOne.equals(expected), 'ONE.not() should equal -2');
  });

  it('should return 0 when called on -1', function () {
    const minusOne = jsbn.BigInteger.ONE.negate();    // -1
    const notMinusOne = minusOne.not();               // ~(-1) → 0
    const expected = jsbn.BigInteger.ZERO;           // 0
    assert.ok(notMinusOne.equals(expected), '-1.not() should equal 0');
  });

  it('should behave like JavaScript BigInt NOT for a positive multi‑digit number', function () {
    // Use a decimal string that requires more than one internal digit
    const decStr = '123456789012345678901234567890';
    const bigInt = new jsbn.BigInteger(decStr, 10);
    const notResult = bigInt.not();

    // Compute the expected value using native BigInt (~x == -x-1)
    const native = BigInt(decStr);
    const expectedNative = ~native; // two’s‑complement NOT
    const expected = new jsbn.BigInteger(expectedNative.toString(), 10);

    assert.ok(
      notResult.equals(expected),
      `not(${decStr}) should equal ${expectedNative.toString()}`
    );
  });

  it('should behave like JavaScript BigInt NOT for a negative multi‑digit number', function () {
    const decStr = '-98765432109876543210987654321';
    const bigInt = new jsbn.BigInteger(decStr, 10);
    const notResult = bigInt.not();

    const native = BigInt(decStr);
    const expectedNative = ~native; // two’s‑complement NOT
    const expected = new jsbn.BigInteger(expectedNative.toString(), 10);

    assert.ok(
      notResult.equals(expected),
      `not(${decStr}) should equal ${expectedNative.toString()}`
    );
  });

  it('should not mutate the original BigInteger instance', function () {
    const original = new jsbn.BigInteger('0', 10);
    const result = original.not();
    const expectedResult = new jsbn.BigInteger('-1', 10);

    // Result must be correct
    assert.ok(result.equals(expectedResult), 'Result should be -1');

    // Original must stay unchanged (still zero)
    assert.ok(
      original.equals(jsbn.BigInteger.ZERO),
      'Original instance must remain unchanged after .not()'
    );
  });
});
