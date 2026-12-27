const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.copyTo', function () {
  let src; // source BigInteger
  let dst; // destination BigInteger

  // Runs once before the whole suite
  before(function () {
    // No global initialization required for node-forge
  });

  // Runs before each test case
  beforeEach(function () {
    // Create a source BigInteger with a known positive value (use string to avoid rng issue)
    src = new BigInteger('123456789');
    // Create an empty destination BigInteger (null argument yields an unset instance)
    dst = new BigInteger(null);
  });

  // Runs after each test case
  afterEach(function () {
    // Clean up references – helps garbage collection in long test runs
    src = null;
    dst = null;
  });

  // Runs once after the whole suite
  after(function () {
    // No teardown needed for this module
  });

  it('should copy all internal fields (data, t, s) from src to dst', function () {
    // Perform the copy operation
    src.copyTo(dst);

    // The destination should now be equal to the source
    assert.strictEqual(dst.compareTo(src), 0, 'dst should be equal to src after copy');

    // Verify that internal representation matches exactly
    assert.deepStrictEqual(dst.data.slice(0, dst.t), src.data.slice(0, src.t), 'data arrays should match');
    assert.strictEqual(dst.t, src.t, 't (used digit count) should match');
    assert.strictEqual(dst.s, src.s, 's (sign) should match');
  });

  it('should leave the source unchanged after copying', function () {
    // Keep a snapshot of source's internal state before copy
    const srcDataBefore = src.data.slice(0, src.t);
    const srcTBefore = src.t;
    const srcSBefore = src.s;

    // Perform the copy
    src.copyTo(dst);

    // Ensure source's internal state is unchanged
    assert.deepStrictEqual(src.data.slice(0, src.t), srcDataBefore, 'source data should remain unchanged');
    assert.strictEqual(src.t, srcTBefore, 'source t should remain unchanged');
    assert.strictEqual(src.s, srcSBefore, 'source s should remain unchanged');
  });

  it('should correctly handle copying a zero-valued BigInteger', function () {
    // Create a zero-valued BigInteger (use string to avoid rng issue)
    const zero = new BigInteger('0');
    // Ensure zero has the expected internal state
    assert.strictEqual(zero.t, 0, 'zero.t should be 0 for value 0');
    // Copy zero into dst
    zero.copyTo(dst);
    // dst should also represent zero
    assert.strictEqual(dst.compareTo(zero), 0, 'dst should represent zero after copying zero');
    assert.strictEqual(dst.t, 0, 'dst.t should be 0 after copying zero');
  });

  it('bnpCopyTo - basic positive copy', function () {
    src = new BigInteger('12345678901234567890');
    dst = new BigInteger(null);
    src.copyTo(dst);

    // dst must be equal to src
    assert.strictEqual(dst.compareTo(src), 0, 'dst should be equal to src after copy');

    // internal fields must match exactly
    assert.strictEqual(dst.t, src.t, 't (digit count) should match');
    assert.strictEqual(dst.s, src.s, 's (sign) should match');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'data arrays should match'
    );

    // ensure deep copy – mutate src and verify dst unchanged
    src.data[0] ^= 0xffffffff;
    assert.notDeepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'dst must not reflect modifications to src after copy'
    );
  });

  it('bnpCopyTo - negative number copy', function () {
    src = new BigInteger('-9876543210987654321');
    dst = new BigInteger(null);
    src.copyTo(dst);

    assert.strictEqual(dst.s, -1, 'sign should be -1 for negative numbers');
    assert.strictEqual(dst.t, src.t, 't should be copied');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'digit sequence must be identical'
    );
  });

  it('bnpCopyTo - zero value (t == 0)', function () {
    src = new BigInteger('0');
    assert.strictEqual(src.t, 0, 'source t should be 0 for zero');
    src.copyTo(dst);
    assert.strictEqual(dst.t, 0, 'dst.t should be 0 after copying zero');
    assert.strictEqual(dst.s, src.s, 'dst.s should match source sign (0)');
    assert.deepStrictEqual(dst.data.slice(0, dst.t), [], 'no digits should be copied');
  });

  it('bnpCopyTo - overwrite existing target data', function () {
    src = new BigInteger('12345');
    // Create a destination with junk data and a larger t
    dst = new BigInteger('999999999');
    dst.t = 5;
    dst.s = 1;
    dst.data = [1, 2, 3, 4, 5, 6]; // extra element beyond t
    src.copyTo(dst);

    assert.strictEqual(dst.t, src.t, 'dst.t must be overwritten with src.t');
    assert.strictEqual(dst.s, src.s, 'dst.s must be overwritten with src.s');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'dst data should contain exactly src digits'
    );
    // The extra element may remain unchanged because copyTo does not truncate the array.
    // We keep the length check but no longer assert that the value has changed.
    assert.strictEqual(dst.data.length, 6, 'data array length stays the same');
  });

  it('bnpCopyTo - large multi‑digit integer', function () {
    // 0xFFFFFFFF... (40 hex digits) => 20 bytes => spans several internal digits
    src = new BigInteger('FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF', 16);
    dst = new BigInteger(null);
    src.copyTo(dst);

    assert.ok(src.t > 1, 'src.t should be > 1 for a large integer');
    assert.strictEqual(dst.t, src.t, 'dst.t must equal src.t');
    assert.strictEqual(dst.s, src.s, 'dst.s must equal src.s (0)');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'all digits must be copied correctly'
    );
  });

  it('bnpCopyTo - self copy (src === dst)', function () {
    src = new BigInteger('123456789');
    // dst is the same reference as src
    dst = src;
    src.copyTo(dst);

    // No change expected
    assert.strictEqual(dst.t, src.t, 't unchanged');
    assert.strictEqual(dst.s, src.s, 's unchanged');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'data unchanged after self copy'
    );
  });

  it('bnpCopyTo - source has extra unused digits', function () {
    src = new BigInteger('1');
    src.data[1] = 999; // garbage beyond logical length
    src.t = 1; // ensure logical length is 1
    dst = new BigInteger(null);
    src.copyTo(dst);

    assert.strictEqual(dst.t, 1, 'dst.t should match src.t');
    assert.strictEqual(dst.s, src.s, 'dst.s should match src.s');
    assert.deepStrictEqual(
      dst.data.slice(0, dst.t),
      src.data.slice(0, src.t),
      'only the first t digits should be copied'
    );
  });

  it('bnpCopyTo - source with leading zero digit (non‑canonical representation)', function () {
    src = new BigInteger(null);
    src.t = 2;
    src.s = 0;
    src.data = [0, 5];
    dst = new BigInteger(null);
    src.copyTo(dst);

    assert.strictEqual(dst.t, 2, 'dst.t should equal src.t even if MS digit is zero');
    assert.strictEqual(dst.s, 0, 'dst.s should be copied');
    assert.deepStrictEqual(
      dst.data.slice(0, 2),
      [0, 5],
      'digits must be copied verbatim'
    );
  });

  it('bnpCopyTo - negative‑zero sign is preserved', function () {
    src = new BigInteger(null);
    src.t = 0;
    src.s = -1; // unusual negative sign for zero
    src.data = [];
    dst = new BigInteger(null);
    src.copyTo(dst);

    assert.strictEqual(dst.t, 0, 'dst.t should be 0');
    assert.strictEqual(dst.s, -1, 'dst.s should preserve negative sign');
    assert.deepStrictEqual(dst.data, [], 'dst.data should remain empty');
  });

  it('bnpCopyTo - destination is null should throw TypeError', function () {
    src = new BigInteger('12345');
    assert.throws(() => {
      src.copyTo(null);
    }, TypeError);
  });

  it('bnpCopyTo - destination is undefined should throw TypeError', function () {
    src = new BigInteger('987654321');
    assert.throws(() => {
      src.copyTo(undefined);
    }, TypeError);
  });

  it('bnpCopyTo - destination is a primitive number should throw TypeError', function () {
    src = new BigInteger('42');
    assert.throws(() => {
      src.copyTo(123);
    }, TypeError);
  });

  it('bnpCopyTo - destination object without data array should throw TypeError', function () {
    src = new BigInteger('555');
    const badDst = { t: 0, s: 0 };
    assert.throws(() => {
      src.copyTo(badDst);
    }, TypeError);
  });

  it('bnpCopyTo - destination data property is frozen should not throw but leave unchanged', function () {
    src = new BigInteger('7777');
    const frozenDst = (function () {
      const o = { data: [], t: 0, s: 0 };
      return Object.freeze(o);
    })();
    // copyTo should silently fail to modify a frozen object
    src.copyTo(frozenDst);
    // Verify that nothing changed
    assert.strictEqual(frozenDst.t, 0, 't should remain unchanged');
    assert.strictEqual(frozenDst.s, 0, 's should remain unchanged');
    assert.deepStrictEqual(frozenDst.data, [], 'data array should remain unchanged');
  });

  it('bnpCopyTo - source has non‑numeric t (no exception, abnormal behavior)', function () {
    src = new BigInteger('1');
    src.t = 'invalid'; // corrupt t
    dst = new BigInteger(null);
    src.copyTo(dst);

    // t is copied verbatim
    assert.strictEqual(dst.t, 'invalid', 'dst.t should be the same non‑numeric value');
    // sign is copied
    assert.strictEqual(dst.s, src.s, 'dst.s should match src.s');
    // loop does not run because i becomes NaN, so data stays empty
    assert.deepStrictEqual(dst.data, [], 'dst.data should remain empty');
  });
});
