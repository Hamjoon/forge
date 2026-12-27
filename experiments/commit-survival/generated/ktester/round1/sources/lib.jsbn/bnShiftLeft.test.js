const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.shiftLeft', function () {
  // Reference to the constructor for convenience
  let BigInteger;

  before(function () {
    // Grab the constructor from the exported module
    BigInteger = node_forge.jsbn.BigInteger;
  });

  it('should return the same value when shifting by 0', function () {
    const a = new BigInteger('12345');
    const shifted = a.shiftLeft(0);
    // shiftLeft returns a new instance; original must stay unchanged
    assert.strictEqual(a.toString(10), '12345');
    assert.strictEqual(shifted.toString(10), '12345');
    // Equality check via .equals()
    assert.ok(shifted.equals(a));
  });

  it('should shift left by 1 bit (multiply by 2)', function () {
    const a = new BigInteger('7'); // 7 * 2 = 14
    const expected = a.multiply(new BigInteger('2'));
    const shifted = a.shiftLeft(1);
    assert.ok(shifted.equals(expected));
    assert.strictEqual(shifted.toString(10), '14');
  });

  it('should shift left by an arbitrary number of bits (multiply by 2^n)', function () {
    const a = new BigInteger('123456789');
    const n = 10; // 2^10 = 1024
    const expected = a.multiply(new BigInteger(String(Math.pow(2, n))));
    const shifted = a.shiftLeft(n);
    assert.ok(shifted.equals(expected));
    assert.strictEqual(shifted.toString(10), (123456789 * 1024).toString());
  });

  it('should handle negative numbers correctly', function () {
    const a = new BigInteger('-3');
    const shifted = a.shiftLeft(2); // -3 * 4 = -12
    const expected = a.multiply(new BigInteger('4'));
    assert.ok(shifted.equals(expected));
    assert.strictEqual(shifted.toString(10), '-12');
  });

  it('should shift left by more than one digit (multiple internal words)', function () {
    // A large decimal number that spans several internal digits
    const a = new BigInteger('123456789012345678901234567890');
    const n = 35; // shift by 35 bits
    const expected = a.multiply(new BigInteger(String(Math.pow(2, n))));
    const shifted = a.shiftLeft(n);
    assert.ok(shifted.equals(expected));
  });

  it('should behave like right shift when given a negative argument', function () {
    const a = new BigInteger('1024');
    const left = a.shiftLeft(-3); // should be equivalent to a.shiftRight(3)
    const right = a.shiftRight(3);
    assert.ok(left.equals(right));
    assert.strictEqual(left.toString(10), '128');
  });

  it('should not modify the original instance', function () {
    const a = new BigInteger('555');
    const copy = a.clone();
    a.shiftLeft(4);
    // Original must remain unchanged after the operation
    assert.ok(a.equals(copy));
  });
});
