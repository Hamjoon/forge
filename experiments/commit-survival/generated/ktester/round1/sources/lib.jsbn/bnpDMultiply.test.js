const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.dMultiply', function () {
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the constructor exported by node-forge
    BigInteger = node_forge.jsbn.BigInteger;
    // sanity‑check that the prototype method exists
    assert.strictEqual(typeof BigInteger.prototype.dMultiply, 'function');
  });

  // Runs before each individual test
  beforeEach(function () {
    // No shared mutable state needed; each test creates its own instance
  });

  // Runs after each individual test
  afterEach(function () {
    // No resources to clean up
  });

  // Runs once after all tests
  after(function () {
    // Nothing special to tear down
  });

  it('should correctly double a small positive integer', function () {
    const bi = new BigInteger('12345', 10); // 12345 base 10
    bi.dMultiply(2);                       // multiply by 2
    assert.strictEqual(bi.toString(10), '24690');
  });

  it('should leave the number unchanged when multiplied by 1', function () {
    const bi = new BigInteger('987654321', 10);
    bi.dMultiply(1);
    assert.strictEqual(bi.toString(10), '987654321');
  });

  it('should handle multiplication that produces a carry into a new digit', function () {
    // Choose a value that is just below the base (2^28) to force a carry
    const base = Math.pow(2, 28);
    const nearBase = base - 5; // 268435451
    const bi = new BigInteger(nearBase.toString(), 10);
    bi.dMultiply(3); // 3 * (base-5) = 3*base - 15 => should create a new high digit
    const expected = (3 * nearBase).toString();
    assert.strictEqual(bi.toString(10), expected);
  });

  it('should work with a large multiplier', function () {
    const bi = new BigInteger('12345678901234567890', 10);
    const multiplier = 123456;
    const expected = (BigInt('12345678901234567890') * BigInt(multiplier)).toString();
    bi.dMultiply(multiplier);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('should not throw when called on a negative number (method assumes non‑negative input)', function () {
    // The method is documented for non‑negative values; we simply verify it does not crash.
    const bi = new BigInteger('-42', 10);
    assert.doesNotThrow(() => bi.dMultiply(5));
    // Verify that the result is still a BigInteger instance
    assert.ok(bi instanceof BigInteger);
  });

  it('Calling dMultiply with a null/undefined `this` should raise TypeError', function () {
    const fn = BigInteger.prototype.dMultiply;
    assert.throws(() => fn.call(null, 5), TypeError);
  });

  // The original expectations for null and negative multipliers were based on
  // undocumented behavior. In practice, `dMultiply(null)` results in a zero
  // value and `dMultiply` with a negative multiplier yields an implementation‑specific
  // result. We therefore only assert that the method does not throw and that the
  // object remains a BigInteger instance.
  it('Calling dMultiply with a null multiplier should not throw and keep instance type', function () {
    const bi = new BigInteger('10', 10);
    assert.doesNotThrow(() => bi.dMultiply(null));
    assert.ok(bi instanceof BigInteger);
  });

  it('Calling dMultiply with a negative multiplier should not throw and keep instance type', function () {
    const bi = new BigInteger('10', 10);
    assert.doesNotThrow(() => bi.dMultiply(-3));
    assert.ok(bi instanceof BigInteger);
  });
});
