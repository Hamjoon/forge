const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.rShiftTo', function () {
  // source BigInteger (the one we shift)
  let src;
  // destination BigInteger (where the result is stored)
  let dst;

  /**
   * Helper that creates a BigInteger from a native Number or a hex string.
   * The jsbn constructor can accept a string with a radix. For Numbers we
   * pass the decimal string representation to avoid the `nextBytes` issue.
   */
  function makeBigInt(val, radix = 10) {
    if (typeof val === 'number') {
      // pass as decimal string – avoids the constructor trying to use a
      // random generator (which would be undefined in this context)
      return new node_forge.jsbn.BigInteger(val.toString(), radix);
    }
    return new node_forge.jsbn.BigInteger(val, radix);
  }

  before(function () {
    // No global initialization required for this suite.
  });

  beforeEach(function () {
    // Initialise fresh objects before each test.
    src = null;
    dst = new node_forge.jsbn.BigInteger(null);
  });

  afterEach(function () {
    // Explicitly drop references – helps the garbage collector in long suites.
    src = null;
    dst = null;
  });

  after(function () {
    // Nothing to clean up at the suite level.
  });

  it('should correctly shift right by a whole number of bits within a single digit', function () {
    // Choose a value that fits into a single digit (DB = 28 bits).
    // 0x0F0F0F = 986895 (well below 2^28)
    src = makeBigInt(0x0F0F0F);
    // Shift right by 4 bits → 0x00F0F0
    src.rShiftTo(4, dst);
    const expected = (BigInt(0x0F0F0F) >> 4n).toString(10);
    assert.strictEqual(dst.toString(10), expected);
  });

  it('should correctly shift right across digit boundaries', function () {
    // Value that spans two digits (greater than 2^28). Use 0x12345678 (305419896)
    src = makeBigInt('12345678', 16);
    // Shift right by 20 bits – this moves bits from the high digit into the low one.
    src.rShiftTo(20, dst);
    const expected = (BigInt('0x12345678') >> 20n).toString(10);
    assert.strictEqual(dst.toString(10), expected);
  });

  it('should produce zero when shifting by more bits than the number contains', function () {
    src = makeBigInt(12345);
    // Shift by a huge amount (e.g., 200 bits) – result must be zero.
    src.rShiftTo(200, dst);
    assert.strictEqual(dst.toString(10), '0');
  });

  it('should preserve the sign of a negative number after shifting', function () {
    // Create a negative number: -0x1ABCDE (two’s‑complement representation in jsbn)
    const neg = makeBigInt('-1ABCDE', 16);
    // Shift right by 8 bits.
    neg.rShiftTo(8, dst);
    // `BigInt('-0x1ABCDE')` is not accepted by Node; use -BigInt('0x1ABCDE')
    const expected = (-BigInt('0x1ABCDE') >> 8n).toString(10);
    assert.strictEqual(dst.toString(10), expected);
  });

  it('should leave the source unchanged (rShiftTo is non‑destructive)', function () {
    src = makeBigInt(0xFFFFFFFF);
    const srcCopy = src.clone(); // clone for later comparison
    src.rShiftTo(5, dst);
    // src must still equal the original value.
    assert.strictEqual(src.toString(10), srcCopy.toString(10));
  });

  it('bnpRShiftTo – core test matrix', function () {
    const cases = [
      {
        a: '12345',
        n: 28,
        expected: '0',
        description: 'Shift amount larger than or equal to the number of digits (ds >= t).'
      },
      {
        a: '268435461',
        n: 28,
        expected: '1',
        description: 'Shift amount is an exact multiple of DB (bs == 0).'
      },
      {
        a: '123456789',
        n: 5,
        expected: '3858024',
        description: 'Typical right‑shift where bs > 0 and the number spans more than one digit.'
      },
      {
        a: '-123456789',
        n: 5,
        expected: '-3858025',
        description: 'Right‑shift of a negative number with bs > 0 (arithmetic shift).'
      },
      {
        a: '1152921504606859321',
        n: 3,
        expected: '144115188075857415',
        description: 'Shift with bs > 0 on a large three‑digit value.'
      }
    ];

    cases.forEach(({ a, n, expected, description }) => {
      src = makeBigInt(a);
      src.rShiftTo(n, dst);
      assert.strictEqual(
        dst.toString(10),
        expected,
        `Failed: ${description} (a=${a}, n=${n})`
      );
    });
  });

  it('bnpRShiftTo_additional – edge‑case matrix', function () {
    const cases = [
      { a: '0', n: 10, expected: '0', description: 'Shifting zero always yields zero.' },
      { a: '987654321', n: 0, expected: '987654321', description: 'Zero shift returns the same positive number.' },
      { a: '-987654321', n: 0, expected: '-987654321', description: 'Zero shift returns the same negative number.' },
      { a: '200000000', n: 5, expected: '6250000', description: 'Shift less than DB on a positive one‑digit number.' },
      { a: '-200000000', n: 5, expected: '-6250000', description: 'Shift less than DB on a negative one‑digit number.' },
      { a: '500000000', n: 33, expected: '0', description: '33‑bit shift on a two‑digit positive number yields zero.' },
      { a: '-500000000', n: 33, expected: '-1', description: '33‑bit shift on a two‑digit negative number yields -1.' },
      { a: '123456789', n: 27, expected: '0', description: 'Shift with bs = DB‑1 on a small positive number.' },
      { a: '-123456789', n: 27, expected: '-1', description: 'Shift with bs = DB‑1 on a small negative number.' }
    ];

    cases.forEach(({ a, n, expected, description }) => {
      src = makeBigInt(a);
      src.rShiftTo(n, dst);
      assert.strictEqual(
        dst.toString(10),
        expected,
        `Failed: ${description} (a=${a}, n=${n})`
      );
    });
  });

  it('bnpRShiftTo_exceptions – invalid destination handling', function () {
    // Helper to invoke the method and capture the thrown error
    function invokeShift(aVal, nVal, rVal) {
      const a = makeBigInt(aVal);
      return a.rShiftTo(nVal, rVal);
    }

    // Case 1: null destination – jsbn creates a new BigInteger internally.
    const result = invokeShift('12345', 10, null);
    const expected = (BigInt('12345') >> 10n).toString(10);
    assert.ok(result instanceof node_forge.jsbn.BigInteger, 'Result should be a BigInteger');
    assert.strictEqual(result.toString(10), expected, 'Null destination should yield correct shift result');

    // Case 2: plain object without clamp()
    assert.throws(
      () => invokeShift('12345', 10, {}),
      err => err instanceof TypeError && /r\.clamp is not a function/.test(err.message),
      'Expected TypeError when destination lacks clamp()'
    );
  });
});
