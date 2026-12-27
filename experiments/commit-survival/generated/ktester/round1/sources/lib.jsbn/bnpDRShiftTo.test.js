const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.drShiftTo', function () {
  let BigInteger;
  let ZERO;

  // Runs once before all tests in this suite
  before(function () {
    // Grab the constructor and a convenient constant from the library
    BigInteger = node_forge.jsbn.BigInteger;
    ZERO = BigInteger.ZERO;
  });

  // Runs before each test case
  beforeEach(function () {
    // No per‑test state needed at the moment
  });

  // Runs after each test case
  afterEach(function () {
    // Explicitly release references – helpful for long test runs
    // (not strictly required for these simple tests)
  });

  // Runs once after all tests have finished
  after(function () {
    // Clean up the module‑level references
    BigInteger = null;
    ZERO = null;
  });

  it('should leave the destination unchanged when shifting by 0', function () {
    // Use string constructor to avoid the rng‑required number constructor
    const src = new BigInteger('123456'); // small positive integer
    const dst = new BigInteger();         // empty destination

    src.drShiftTo(0, dst);               // n = 0 → no shift

    // The destination must now be equal to the source
    assert.strictEqual(dst.compareTo(src), 0);
  });

  it('should produce zero when shifting by a digit count >= length', function () {
    const src = new BigInteger('1'); // single‑digit value
    const dst = new BigInteger();

    src.drShiftTo(1, dst); // shift by one digit (DB bits)

    // Result should be exactly zero
    assert.strictEqual(dst.compareTo(ZERO), 0);
  });

  it('should correctly shift right by one digit (DB bits)', function () {
    // Build a value that spans two digits.
    // Using a binary string makes the digit layout predictable.
    // The value 0x1_0000000 (1 followed by DB zeros) occupies two digits.
    const bigHex = '10000000'; // 0x10000000 = 2^28, one full digit for DB=28
    const src = new BigInteger(bigHex, 16);
    const dst = new BigInteger();

    // Shift right by one digit → should drop the low digit and keep the high one.
    src.drShiftTo(1, dst);

    // After shifting, dst should equal 1 (the high digit that remained)
    const expected = new BigInteger('1');
    assert.strictEqual(dst.compareTo(expected), 0);
  });

  it('should not modify the source object', function () {
    const src = new BigInteger('42');
    const srcCopy = new BigInteger();
    src.copyTo(srcCopy); // preserve original state

    const dst = new BigInteger();
    src.drShiftTo(1, dst);

    // Ensure the source is still the original value
    assert.strictEqual(src.compareTo(srcCopy), 0);
  });
});
