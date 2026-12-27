const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.drShiftTo', function () {
  // Hold references that will be (re)created for each test
  let bigInt;   // the source BigInteger
  let result;   // the destination BigInteger

  // Runs once before the suite
  before(function () {
    // No global initialization required for jsbn
  });

  // Runs before each test case
  beforeEach(function () {
    // A reasonably large integer (more than one internal digit)
    const decimalStr = '123456789012345678901234567890';
    bigInt = new node_forge.jsbn.BigInteger(decimalStr, 10);
    // Destination object – must be an *unset* BigInteger as required by drShiftTo
    result = new node_forge.jsbn.BigInteger(null);
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly drop references – helps the GC in long test runs
    bigInt = null;
    result = null;
  });

  // Runs once after the suite
  after(function () {
    // Nothing to clean up globally
  });

  it('should copy the value unchanged when shifting by 0 digits', function () {
    bigInt.drShiftTo(0, result);
    assert.strictEqual(result.toString(10), bigInt.toString(10));
  });

  it('should shift right by one internal digit (DB bits)', function () {
    // Number of bits per digit (DB) is stored on each instance
    const db = bigInt.DB; // e.g., 28
    // Expected value = floor(original / 2^DB)
    const expected = (BigInt(bigInt.toString(10)) >> BigInt(db)).toString();

    bigInt.drShiftTo(1, result);
    assert.strictEqual(result.toString(10), expected);
  });

  it('should produce zero when shifting by more digits than the number has', function () {
    // Shift by a large number of digits – larger than the internal length
    const shiftDigits = bigInt.t + 5; // ensure we go past the most‑significant digit
    bigInt.drShiftTo(shiftDigits, result);
    // The result should be the canonical zero representation
    assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
    assert.strictEqual(result.toString(10), '0');
  });

  it('must not modify the original BigInteger', function () {
    const originalStr = bigInt.toString(10);
    bigInt.drShiftTo(1, result);
    // Original should stay the same
    assert.strictEqual(bigInt.toString(10), originalStr);
  });
});
