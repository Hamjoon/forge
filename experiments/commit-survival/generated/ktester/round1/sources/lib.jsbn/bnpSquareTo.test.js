const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper that uses the internal `squareTo` method to obtain a squared
 * BigInteger without mutating the source.
 *
 * @param {BigInteger} src - the number to square
 * @returns {BigInteger} the squared value
 */
function square(src) {
  // `squareTo` writes the result into a destination BigInteger.
  const dst = new BigInteger();
  src.squareTo(dst);
  return dst;
}

describe('jsbn.BigInteger.prototype.square', function () {
  // Instances used in each test
  let a;

  before(function () {
    // No global initialization required for this suite
  });

  beforeEach(function () {
    // Create a fresh BigInteger (value 0) before each test to guarantee isolation.
    // NOTE: Using a string to represent zero avoids the `fromNumber` overload
    // that expects a bit length and a random generator.
    a = new BigInteger('0');
  });

  afterEach(function () {
    // Release references – helps GC and prevents accidental cross‑test reuse.
    a = null;
  });

  after(function () {
    // No global teardown needed.
  });

  // -----------------------------------------------------------------
  // Individual test cases
  // -----------------------------------------------------------------

  it('square – zero operand', function () {
    const src = new BigInteger('0');
    const r = square(src);
    assert.strictEqual(r.toString(), '0');
  });

  it('square – single‑digit operand (no overflow branch)', function () {
    const src = new BigInteger('12345');
    const r = square(src);
    assert.strictEqual(r.toString(), '152399025');
  });

  it('square – multi‑digit operand (overflow branch taken)', function () {
    // 0xfffffff0fffffff == 2^56‑1
    const src = new BigInteger('0fffffff0fffffff', 16);
    const r = square(src);
    assert.strictEqual(
      r.toString(),
      '5192296858534827484415308253364225'
    );
  });

  it('square – negative operand', function () {
    const src = new BigInteger('-12345');
    const r = square(src);
    assert.strictEqual(r.toString(), '152399025');
  });

  it('square – operand with a leading zero digit (power of the internal radix)', function () {
    // 0x10000000 == 2^28
    const src = new BigInteger('10000000', 16);
    const r = square(src);
    assert.strictEqual(r.toString(), '72057594037927936');
  });

  it('square – three‑digit max operand (cascade carry across several digits)', function () {
    // 0fffffff0fffffff0fffffff == 2^84‑1
    const src = new BigInteger('0fffffff0fffffff0fffffff', 16);
    const r = square(src);
    assert.strictEqual(
      r.toString(),
      '374144419156711147060143278489742225363721140404225'
    );
  });

  it('square – reuse of a pre‑existing destination variable (no side‑effects)', function () {
    const src = new BigInteger('123456789');
    // Destination variable already holds a large number; we simply overwrite it.
    const dst = new BigInteger('987654321987654321987654321');
    src.squareTo(dst);
    assert.strictEqual(dst.toString(), '15241578750190521');
  });

  it('square – null source operand', function () {
    const src = null;
    assert.throws(() => {
      // Attempting to call `squareTo` on null should throw a TypeError.
      src.squareTo(new BigInteger());
    }, TypeError);
  });

  it('square – undefined source operand', function () {
    let src; // undefined
    assert.throws(() => {
      src.squareTo(new BigInteger());
    }, TypeError);
  });

  it('square – source not a BigInteger (primitive number)', function () {
    const src = 12345; // primitive
    assert.throws(() => {
      src.squareTo(new BigInteger());
    }, TypeError);
  });
});
