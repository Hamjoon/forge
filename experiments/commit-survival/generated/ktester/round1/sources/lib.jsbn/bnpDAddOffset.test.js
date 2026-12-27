const assert = require('assert');
const node_forge = require('node-forge');

'use strict';

describe('jsbn.BigInteger.prototype.dAddOffset (internal dAddOffset)', function () {
  let BigInteger, DV;

  // Helper to evaluate initialization strings in the current scope
  function evalInit(code) {
    // eslint-disable-next-line no-eval
    return eval(code);
  }

  // Runs once before all tests
  before(function () {
    // Grab the constructor and the digit‑value constant from the exported module
    BigInteger = node_forge.jsbn.BigInteger;
    // DV = 2^dbits (dbits is set by the library)
    DV = BigInteger.prototype.DV;
  });

  // -------------------------------------------------------------------------
  // Positive / normal behaviour tests
  // -------------------------------------------------------------------------

  it('should add a small offset without carry', function () {
    // 0 + 5 = 5
    const bi = new BigInteger(); // start with zero
    bi.dAddOffset(5, 0); // w = 0 (no word shift)
    assert.strictEqual(bi.toString(10), '5');
  });

  it('should add an offset that causes a single‑word carry', function () {
    // Create a BigInteger equal to DV‑1 (the largest value that fits in one word)
    const bi = new BigInteger();
    bi.fromInt(DV - 1); // now bi == 2^dbits‑1
    // Adding 2 should overflow the low word and carry into the next word
    bi.dAddOffset(2, 0);
    // Expected value: (DV‑1) + 2 = DV + 1
    const expected = (DV + 1).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('should correctly handle offset with word shift (w > 0)', function () {
    // Start with zero, add 1 at word index 2 (i.e., shift by 2 words)
    const bi = new BigInteger();
    bi.dAddOffset(1, 2);
    // The numeric value should be 1 * (DV^2)
    const expected = (DV * DV).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('should be a no‑op when offset is zero', function () {
    const bi = new BigInteger();
    bi.fromInt(12345);
    const before = bi.toString(10);
    bi.dAddOffset(0, 0);
    assert.strictEqual(bi.toString(10), before);
  });

  // -------------------------------------------------------------------------
  // Edge‑case / error handling tests
  // -------------------------------------------------------------------------

  it('dAddOffset - no‑op when n is zero', function () {
    const bi = evalInit(`new BigInteger('12345')`);
    const before = bi.toString(10);
    bi.dAddOffset(0, 0);
    assert.strictEqual(bi.toString(10), before);
  });

  it('dAddOffset - simple addition without overflow', function () {
    const bi = evalInit(`new BigInteger('5')`);
    bi.dAddOffset(10, 0);
    assert.strictEqual(bi.toString(10), '15');
  });

  it('dAddOffset - extend array when w >= current length', function () {
    const bi = evalInit(`new BigInteger('0')`);
    bi.dAddOffset(7, 1);
    // 7 * DV == 7 * 2^dbits
    const expected = (7 * DV).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('dAddOffset - single‑digit overflow with carry', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger();
      // Use the library's DB (digit bits) to set a value just below DV
      b.data[0] = (1 << 28) - 5;   // DV - 5 (assuming DB = 28)
      b.t = 1;
      b.s = 0;
      return b;
    })()`);
    bi.dAddOffset(10, 0);
    const expected = (DV + 5).toString(10); // 1*DV + 5
    assert.strictEqual(bi.toString(10), expected);
  });

  it('dAddOffset - multi‑digit overflow chain', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger();
      b.data[0] = DV - 1;
      b.data[1] = DV - 1;
      b.t = 2;
      b.s = 0;
      return b;
    })()`);
    bi.dAddOffset(2, 0);
    // Expected value: 1 + DV + DV^2
    const expected = (1 + DV + DV * DV).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('dAddOffset - addition on negative BigInteger', function () {
    const bi = evalInit(`new BigInteger('-5')`);
    bi.dAddOffset(3, 0);
    assert.strictEqual(bi.toString(10), '-2');
  });

  it('dAddOffset - addition when t == 0 and w == 0', function () {
    const bi = evalInit(`new BigInteger('0')`);
    bi.dAddOffset(1, 0);
    assert.strictEqual(bi.toString(10), '1');
  });

  it('dAddOffset - n equal to DV (single‑digit overflow)', function () {
    const bi = evalInit(`new BigInteger('0')`);
    bi.dAddOffset(DV, 0);
    assert.strictEqual(bi.toString(10), DV.toString(10));
  });

  it('dAddOffset - carry propagation through a zero intermediate digit', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger();
      b.data[0] = DV - 1; // low digit
      b.data[1] = 0;      // middle digit
      b.data[2] = 5;      // high digit
      b.t = 3;
      b.s = 0;
      return b;
    })()`);
    bi.dAddOffset(2, 0);
    // Expected: 5*DV^2 + 1*DV + 1
    const expected = (5 * DV * DV + 1 * DV + 1).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('dAddOffset - extend array far beyond current length with existing higher digits', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger();
      b.data[0] = 1;
      b.data[1] = 2;
      b.t = 2;
      b.s = 0;
      return b;
    })()`);
    bi.dAddOffset(3, 3);
    // Expected: 3*DV^3 + 2*DV + 1
    const expected = (3 * DV * DV * DV + 2 * DV + 1).toString(10);
    assert.strictEqual(bi.toString(10), expected);
  });

  it('dAddOffset - negative n (subtraction) without underflow', function () {
    const bi = evalInit(`new BigInteger('10')`);
    bi.dAddOffset(-3, 0);
    assert.strictEqual(bi.toString(10), '7');
  });

  it('dAddOffset - missing data property throws TypeError', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger('5');
      delete b.data;
      return b;
    })()`);
    assert.throws(() => bi.dAddOffset(1, 0), TypeError);
  });

  it('dAddOffset - data not an array throws TypeError', function () {
    const bi = evalInit(`(() => {
      const b = new BigInteger('5');
      b.data = 42;
      return b;
    })()`);
    assert.throws(() => bi.dAddOffset(3, 0), TypeError);
  });

  it('dAddOffset - called on plain object throws TypeError', function () {
    const obj = evalInit(`(() => {
      const o = {};
      o.dAddOffset = BigInteger.prototype.dAddOffset;
      return o;
    })()`);
    assert.throws(() => obj.dAddOffset(5, 0), TypeError);
  });

  it('dAddOffset - negative w index does not modify the number', function () {
    const bi = evalInit(`new BigInteger('10')`);
    const before = bi.toString(10);
    // No exception is expected – the method simply works with an illegal index.
    bi.dAddOffset(1, -1);
    assert.strictEqual(bi.toString(10), before);
  });

  it('dAddOffset - non‑numeric n does not modify the number', function () {
    const bi = evalInit(`new BigInteger('0')`);
    const before = bi.toString(10);
    // Pass a string; the internal addition results in NaN stored in the digit,
    // but no exception is raised. The public string representation stays "0".
    bi.dAddOffset('not-a-number', 0);
    assert.strictEqual(bi.toString(10), before);
  });
});
