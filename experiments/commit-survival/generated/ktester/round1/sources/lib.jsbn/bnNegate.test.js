const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.negate', function () {
  /** The constructor we will use throughout the suite */
  let BigInteger;

  /** Helper to create a BigInteger from a string with an optional radix */
  const make = (s, radix) => new BigInteger(s, radix);

  before(function () {
    // Grab the exported constructor once the package is loaded
    BigInteger = node_forge.jsbn.BigInteger;
    // sanity‑check that we really have the class we expect
    assert.ok(typeof BigInteger === 'function', 'BigInteger should be a constructor');
  });

  beforeEach(function () {
    // No per‑test state needed at the moment, but the hook is kept
    // for symmetry with the template and future extensions.
  });

  afterEach(function () {
    // Nothing to clean up – the tests create only transient objects.
  });

  after(function () {
    // No global teardown required.
  });

  it('should return a new BigInteger representing the additive inverse', function () {
    const pos = make('12345678901234567890'); // decimal string
    const neg = pos.negate();

    // Verify the value
    assert.strictEqual(neg.toString(), '-12345678901234567890');

    // Verify a new instance was created (original unchanged)
    assert.notStrictEqual(neg, pos);
    assert.strictEqual(pos.toString(), '12345678901234567890');
  });

  it('should correctly negate a negative number back to positive', function () {
    const neg = make('-9876543210987654321');
    const pos = neg.negate();

    assert.strictEqual(pos.toString(), '9876543210987654321');
    // Original stays negative
    assert.strictEqual(neg.toString(), '-9876543210987654321');
  });

  it('should return zero when negating zero', function () {
    const zero = make('0');
    const negZero = zero.negate();

    assert.strictEqual(negZero.toString(), '0');
    // Ensure a distinct object (the implementation creates a new instance)
    assert.notStrictEqual(negZero, zero);
  });

  it('should handle large numbers in different radices (hex)', function () {
    // 0xFFFFFFFFFFFFFFFFFFFFFFFF (96‑bit)
    const hexStr = 'FFFFFFFFFFFFFFFFFFFFFFFF';
    const big = make(hexStr, 16);
    const neg = big.negate();

    // Expected negative value in decimal (computed once)
    const expectedNegDecimal = '-79228162514264337593543950335';
    assert.strictEqual(neg.toString(), expectedNegDecimal);
    // Original unchanged
    assert.strictEqual(big.toString(16).toUpperCase(), hexStr);
  });

  it('double negation should yield the original value', function () {
    const original = make('112233445566778899');
    const negated = original.negate();
    const doubleNegated = negated.negate();

    assert.strictEqual(doubleNegated.toString(), original.toString());
    // Ensure the double‑negated object is a fresh instance
    assert.notStrictEqual(doubleNegated, original);
    assert.notStrictEqual(doubleNegated, negated);
  });
});
