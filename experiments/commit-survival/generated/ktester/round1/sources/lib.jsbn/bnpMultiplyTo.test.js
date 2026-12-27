const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.multiplyTo', function () {
  // Helper to create a BigInteger from a decimal string
  function bi(str) {
    return new BigInteger(str, 10);
  }

  // Helper to compute expected product using native BigInt (for large numbers)
  function expectedProduct(aStr, bStr) {
    return (BigInt(aStr) * BigInt(bStr)).toString();
  }

  it('should multiply two positive small integers correctly', function () {
    const a = bi('123');
    const b = bi('456');
    const r = new BigInteger(null); // empty result container
    a.multiplyTo(b, r);
    assert.strictEqual(r.toString(10), '56088');
    // original operands must stay unchanged
    assert.strictEqual(a.toString(10), '123');
    assert.strictEqual(b.toString(10), '456');
  });

  it('should handle multiplication with a negative operand', function () {
    const a = bi('-12');
    const b = bi('5');
    const r = new BigInteger(null);
    a.multiplyTo(b, r);
    assert.strictEqual(r.toString(10), '-60');
    // operands unchanged
    assert.strictEqual(a.toString(10), '-12');
    assert.strictEqual(b.toString(10), '5');
  });

  it('should produce a positive result when both operands are negative', function () {
    const a = bi('-7');
    const b = bi('-8');
    const r = new BigInteger(null);
    a.multiplyTo(b, r);
    assert.strictEqual(r.toString(10), '56');
  });

  it('should return zero when one operand is zero', function () {
    const a = bi('0');
    const b = bi('999999');
    const r = new BigInteger(null);
    a.multiplyTo(b, r);
    assert.strictEqual(r.toString(10), '0');
  });

  it('should correctly multiply large numbers spanning multiple digits', function () {
    const aStr = '12345678901234567890';
    const bStr = '98765432109876543210';
    const a = bi(aStr);
    const b = bi(bStr);
    const r = new BigInteger(null);
    a.multiplyTo(b, r);
    const expected = expectedProduct(aStr, bStr);
    assert.strictEqual(r.toString(10), expected);
  });

  it('should not modify the source BigIntegers after multiplication', function () {
    const a = bi('321');
    const b = bi('654');
    const aBefore = a.toString(10);
    const bBefore = b.toString(10);
    const r = new BigInteger(null);
    a.multiplyTo(b, r);
    assert.strictEqual(a.toString(10), aBefore);
    assert.strictEqual(b.toString(10), bBefore);
  });
});
