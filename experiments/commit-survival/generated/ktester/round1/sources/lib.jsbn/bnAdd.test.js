const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.add', function () {
  // Reference to the constructor exported by node-forge
  let BigInteger;

  // Runs once before the suite starts
  before(function () {
    // Grab the BigInteger constructor from the jsbn namespace
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs after the suite finishes
  after(function () {
    // Release the reference (optional, helps garbage collection)
    BigInteger = null;
  });

  it('adds two positive integers correctly', function () {
    const a = new BigInteger('12345');
    const b = new BigInteger('67890');
    const sum = a.add(b);
    assert.strictEqual(sum.toString(), '80235');
  });

  it('adds a positive and a negative integer correctly', function () {
    const a = new BigInteger('1000');
    const b = new BigInteger('-250');
    const sum = a.add(b);
    assert.strictEqual(sum.toString(), '750');
  });

  it('returns a new BigInteger and does not mutate the operands', function () {
    const a = new BigInteger('5');
    const b = new BigInteger('7');
    const sum = a.add(b);
    // The result must be a distinct object
    assert.notStrictEqual(sum, a);
    assert.notStrictEqual(sum, b);
    // Original operands must stay unchanged
    assert.strictEqual(a.toString(), '5');
    assert.strictEqual(b.toString(), '7');
  });

  it('adds two positive numbers of equal length (123 + 456 = 579)', function () {
    const left = new BigInteger('123', 10);
    const right = new BigInteger('456', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '579');
  });

  it('adds a smaller positive number to a larger one (1000 + 5 = 1005)', function () {
    const left = new BigInteger('1000', 10);
    const right = new BigInteger('5', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '1005');
  });

  it('adds a larger positive number to a smaller one (5 + 1000 = 1005)', function () {
    const left = new BigInteger('5', 10);
    const right = new BigInteger('1000', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '1005');
  });

  it('addition that overflows the most‑significant digit (2^28‑1 + 1 = 268435456)', function () {
    const left = new BigInteger('268435455', 10); // 2^28‑1
    const right = new BigInteger('1', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '268435456');
  });

  it('adds a negative number to a positive one (10 + (-3) = 7)', function () {
    const left = new BigInteger('10', 10);
    const right = new BigInteger('-3', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '7');
  });

  it('adds two numbers with opposite signs and equal magnitude (5 + (-5) = 0)', function () {
    const left = new BigInteger('5', 10);
    const right = new BigInteger('-5', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '0');
  });

  it('adds two negative numbers (-20 + (-30) = -50)', function () {
    const left = new BigInteger('-20', 10);
    const right = new BigInteger('-30', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '-50');
  });

  it('negative overflow (-(2^28‑1) + (-1) = -268435456)', function () {
    const left = new BigInteger('-268435455', 10); // -(2^28‑1)
    const right = new BigInteger('-1', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '-268435456');
  });

  it('adds zero to a positive number (0 + 12345 = 12345)', function () {
    const left = new BigInteger('0', 10);
    const right = new BigInteger('12345', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '12345');
  });

  it('adds zero to a negative number (0 + (-6789) = -6789)', function () {
    const left = new BigInteger('0', 10);
    const right = new BigInteger('-6789', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '-6789');
  });

  it('adds a positive number larger in magnitude to a negative number (-5 + 10 = 5)', function () {
    const left = new BigInteger('-5', 10);
    const right = new BigInteger('10', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '5');
  });

  it('adds a smaller positive number to a larger negative number (-10 + 3 = -7)', function () {
    const left = new BigInteger('-10', 10);
    const right = new BigInteger('3', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '-7');
  });

  it('adds two large positive numbers without extra most‑significant digit', function () {
    const left = new BigInteger('12345678901234567890', 10);
    const right = new BigInteger('98765432109876543210', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '111111111011111111100');
  });

  it('adds a large number to a small one causing overflow (1 + 99999999999999999999 = 100000000000000000000)', function () {
    const left = new BigInteger('1', 10);
    const right = new BigInteger('99999999999999999999', 10);
    const sum = left.add(right);
    assert.strictEqual(sum.toString(), '100000000000000000000');
  });

  it('throws TypeError when operand is not a BigInteger', function () {
    const left = new BigInteger('10', 10);
    const badOperand = 5; // a plain number, not a BigInteger
    assert.throws(() => left.add(badOperand), TypeError);
  });

  it('throws TypeError when the receiver (this) is not a BigInteger', function () {
    const bogusThis = {}; // not a BigInteger
    const right = new BigInteger('123', 10);
    assert.throws(() => {
      // Directly invoke the prototype method with an invalid `this`
      BigInteger.prototype.add.call(bogusThis, right);
    }, TypeError);
  });
});
