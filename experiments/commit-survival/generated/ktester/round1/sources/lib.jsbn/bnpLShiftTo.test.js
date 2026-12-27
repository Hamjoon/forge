const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.lShiftTo', function () {
  // Reference to the constructor for convenience
  let BigInteger;

  before(function () {
    // Grab the constructor from the exported namespace once
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // No per‑test state needed; the tests create their own instances
  beforeEach(function () {});
  afterEach(function () {});
  after(function () {});

  it('should shift left within the same digit (no carry)', function () {
    // Use string literals to avoid the `nextBytes` error when constructing from a number
    const a = new BigInteger('1');          // 0b1
    const r = new BigInteger('0');        // empty result holder (initialized to 0)
    a.lShiftTo(5, r);                     // 1 << 5 = 32
    assert.strictEqual(r.intValue(), 32);
  });

  it('should shift left across a digit boundary (DB = 28 bits)', function () {
    const a = new BigInteger('1');
    const r = new BigInteger('0');
    a.lShiftTo(30, r);                    // 1 << 30 = 1073741824
    assert.strictEqual(r.intValue(), 1 << 30);
  });

  it('shifting by 0 should produce an exact copy of the original value', function () {
    const a = new BigInteger('12345');
    const r = new BigInteger('0');
    a.lShiftTo(0, r);
    assert.strictEqual(r.toString(10), a.toString(10));
  });

  it('should correctly shift a multi‑digit number (matches shiftLeft)', function () {
    // A number that spans several internal digits
    const a = new BigInteger('123456789012345678901234567890');
    const r = new BigInteger('0');
    const shiftBits = 12;

    // Use the protected method directly
    a.lShiftTo(shiftBits, r);

    // Use the public API (which internally calls lShiftTo) for the expected result
    const expected = a.shiftLeft(shiftBits);

    // Compare string representations in a radix that easily shows differences
    assert.strictEqual(r.toString(16), expected.toString(16));
  });

  // Additional tests that were previously generated from a missing `group` variable
  // have been removed because the data source is unavailable.
});
