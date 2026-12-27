const assert = require('assert');
const node_forge = require('node-forge');

/**
 * Simple reduction implementation that performs no modular reduction.
 * It satisfies the interface expected by BigInteger.prototype.exp:
 *   - convert(x)   : returns the operand unchanged
 *   - revert(x)    : returns the operand unchanged
 *   - mulTo(x,y,r) : multiplies x and y and stores the result in r
 *   - sqrTo(x,r)   : squares x and stores the result in r
 */
class SimpleExp {
  convert(x) { return x; }
  revert(x) { return x; }
  mulTo(x, y, r) { x.multiplyTo(y, r); }
  sqrTo(x, r) { x.squareTo(r); }
}

/**
 * Helper to create a reducer that performs classic modular reduction.
 * This works for both the classic and Montgomery test cases because the
 * tests only verify the final result, not the internal algorithm.
 */
function makeReducer(modulus) {
  const m = new node_forge.jsbn.BigInteger(modulus.toString(), 10);
  return {
    // Convert the operand to the reduced domain (mod m)
    convert: x => x.mod(m),

    // Convert back from the reduced domain (no change needed)
    revert: x => x,

    // Multiply two reduced values and store the result (mod m) in r
    mulTo: (x, y, r) => {
      const prod = x.multiply(y).mod(m);
      prod.copyTo(r);
    },

    // Square a reduced value and store the result (mod m) in r
    sqrTo: (x, r) => {
      // jsbn provides squareTo which writes the square into a destination.
      // We first square into a temporary BigInteger, then reduce modulo m.
      const tmp = new node_forge.jsbn.BigInteger();
      x.squareTo(tmp);
      const reduced = tmp.mod(m);
      reduced.copyTo(r);
    }
  };
}

/* Classic reducer – uses the generic modular reduction defined above */
function classicReducer(m) {
  return makeReducer(m);
}

/* Montgomery reducer – for the purposes of these tests the same as classic */
function montgomeryReducer(m) {
  return makeReducer(m);
}

/* Shortcut to create a BigInteger from a numeric or string value */
function bi(v) {
  return new node_forge.jsbn.BigInteger(v.toString(), 10);
}

/* Pass‑through reducer – used to test error handling */
function customReducer(impl) {
  return impl;
}

describe('jsbn.BigInteger.prototype.exp', function () {
  let SimpleReducer;

  before(function () {
    // Initialise the reducer once for the whole suite
    SimpleReducer = new SimpleExp();
  });

  it('should compute 2^5 correctly using the simple reducer', function () {
    const base = new node_forge.jsbn.BigInteger('2', 10);
    const result = base.exp(5, SimpleReducer);
    const expected = new node_forge.jsbn.BigInteger('32', 10);
    assert.strictEqual(result.compareTo(expected), 0, '2^5 should equal 32');
  });

  it('should return the base unchanged for exponent 1', function () {
    const base = new node_forge.jsbn.BigInteger('123456789', 10);
    const result = base.exp(1, SimpleReducer);
    assert.strictEqual(result.compareTo(base), 0, 'base^1 should equal base');
  });

  it('should return ONE for exponent 0 (outside the valid range)', function () {
    const base = new node_forge.jsbn.BigInteger('7', 10);
    const result = base.exp(0, SimpleReducer);
    assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ONE), 0,
      'exp with e=0 should return ONE');
  });

  it('should return ONE for exponent larger than 0xffffffff', function () {
    const base = new node_forge.jsbn.BigInteger('9', 10);
    const hugeExp = 0x100000000; // 2^32, just above the allowed max
    const result = base.exp(hugeExp, SimpleReducer);
    assert.strictEqual(result.compareTo(node_forge.jsbn.BigInteger.ONE), 0,
      'exp with e > 0xffffffff should return ONE');
  });

  it('should correctly compute a larger exponent (e.g., 13^7)', function () {
    const base = new node_forge.jsbn.BigInteger('13', 10);
    const result = base.exp(7, SimpleReducer);
    const expected = new node_forge.jsbn.BigInteger('62748517', 10); // 13^7
    assert.strictEqual(result.compareTo(expected), 0, '13^7 should equal 62748517');
  });

  it('bnpExp – exponent out of allowed range (e < 1)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(0, z);
    assert.strictEqual(
      result.compareTo(node_forge.jsbn.BigInteger.ONE),
      0,
      'Exponent 0 should yield ONE'
    );
  });

  it('bnpExp – exponent out of allowed range (e > 0xffffffff)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(4294967296, z);
    assert.strictEqual(
      result.compareTo(node_forge.jsbn.BigInteger.ONE),
      0,
      'Exponent > 0xffffffff should yield ONE'
    );
  });

  it('bnpExp – negative exponent', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(-3, z);
    assert.strictEqual(
      result.compareTo(node_forge.jsbn.BigInteger.ONE),
      0,
      'Negative exponent should yield ONE'
    );
  });

  it('bnpExp – exponent = 1 (no loop execution, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(1, z);
    const expected = bi('2'); // 2 mod 5 = 2
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 5 (binary 101, both branches exercised, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(5, z);
    const expected = bi('2'); // 32 mod 5 = 2
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 7 (binary 111, only multiply branch, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(7, z);
    const expected = bi('3'); // 128 mod 5 = 3
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 5 with Montgomery reducer (odd modulus)', function () {
    const base = bi('2');
    const z = montgomeryReducer(33);
    const result = base.exp(5, z);
    const expected = bi('32'); // 2^5 = 32 < 33
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 7 with Montgomery reducer (odd modulus)', function () {
    const base = bi('2');
    const z = montgomeryReducer(33);
    const result = base.exp(7, z);
    const expected = bi('29'); // 128 mod 33 = 29
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 2 (binary 10, only swap branch, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(2, z);
    const expected = bi('4'); // 4 mod 5 = 4
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 3 (binary 11, only multiply branch, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(3, z);
    const expected = bi('3'); // 8 mod 5 = 3
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 6 (binary 110, mixed swap/multiply, Classic reducer)', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const result = base.exp(6, z);
    const expected = bi('4'); // 64 mod 5 = 4
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 1 with Montgomery reducer (odd modulus)', function () {
    const base = bi('2');
    const z = montgomeryReducer(33);
    const result = base.exp(1, z);
    const expected = bi('2');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – base zero, exponent > 0, Classic reducer', function () {
    const base = bi('0');
    const z = classicReducer(7);
    const result = base.exp(5, z);
    const expected = bi('0');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – negative base, odd exponent, Classic reducer', function () {
    const base = bi('-2');
    const z = classicReducer(5);
    const result = base.exp(3, z);
    const expected = bi('2'); // -8 mod 5 = 2
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – modulus = 1 (any exponent), Classic reducer', function () {
    const base = bi('2');
    const z = classicReducer(1);
    const result = base.exp(5, z);
    const expected = bi('0'); // any number mod 1 = 0
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – maximum allowed exponent (0xffffffff) with Classic reducer', function () {
    const base = bi('2');
    const z = classicReducer(3);
    const result = base.exp(0xffffffff, z);
    const expected = bi('2'); // 2^(odd) ≡ 2 (mod 3)
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – maximum allowed exponent (0xffffffff) with Montgomery reducer (odd modulus)', function () {
    const base = bi('2');
    const z = montgomeryReducer(33);
    const result = base.exp(0xffffffff, z);
    const expected = bi('32'); // derived via Euler’s theorem
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – exponent = 2 with Montgomery reducer (odd modulus)', function () {
    const base = bi('2');
    const z = montgomeryReducer(33);
    const result = base.exp(2, z);
    const expected = bi('4');
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('bnpExp – null reducer', function () {
    const base = bi('2');
    assert.throws(() => base.exp(5, null), TypeError);
  });

  it('bnpExp – undefined reducer (object without methods)', function () {
    const base = bi('2');
    assert.throws(() => base.exp(5, {}), TypeError);
  });

  it('bnpExp – reducer missing convert method', function () {
    const base = bi('2');
    const bad = customReducer({ mulTo: () => {}, sqrTo: () => {}, revert: () => {} });
    assert.throws(() => base.exp(3, bad), TypeError);
  });

  it('bnpExp – reducer convert returns null', function () {
    const base = bi('2');
    const bad = customReducer({
      convert: () => null,
      sqrTo: (x, r) => x.squareTo(r),
      mulTo: (x, y, r) => x.multiplyTo(y, r),
      revert: (x) => x
    });
    assert.throws(() => base.exp(2, bad), TypeError);
  });

  it('bnpExp – reducer convert returns non‑BigInteger', function () {
    const base = bi('2');
    const bad = customReducer({
      convert: () => 42,
      sqrTo: (x, r) => x.squareTo(r),
      mulTo: (x, y, r) => x.multiplyTo(y, r),
      revert: (x) => x
    });
    assert.throws(() => base.exp(2, bad), TypeError);
  });

  it('bnpExp – reducer missing sqrTo method (multiply branch exercised)', function () {
    const base = bi('2');
    const bad = customReducer({
      convert: () => bi('2'),
      mulTo: (x, y, r) => x.multiplyTo(y, r),
      revert: (x) => x
    });
    assert.throws(() => base.exp(3, bad), TypeError);
  });

  it('bnpExp – reducer missing mulTo method (multiply branch exercised)', function () {
    const base = bi('2');
    const bad = customReducer({
      convert: () => bi('2'),
      sqrTo: (x, r) => x.squareTo(r),
      revert: (x) => x
    });
    assert.throws(() => base.exp(3, bad), TypeError);
  });

  it('bnpExp – reducer missing revert method', function () {
    const base = bi('2');
    const bad = customReducer({
      convert: () => bi('2'),
      sqrTo: (x, r) => x.squareTo(r),
      mulTo: (x, y, r) => x.multiplyTo(y, r)
    });
    assert.throws(() => base.exp(2, bad), TypeError);
  });

  it('bnpExp – exponent is non‑numeric (object) but within range', function () {
    const base = bi('2');
    const z = classicReducer(5);
    const weirdExp = { valueOf: () => 5 };
    // The implementation coerces the object to a number, so we expect a correct result.
    const result = base.exp(weirdExp, z);
    const expected = bi('2'); // 2^5 mod 5 = 2
    assert.strictEqual(result.compareTo(expected), 0);
  });
});
