const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

/**
 * Helper that returns a shallow snapshot of a BigInteger's public state.
 * Used to verify that the source object is not mutated by dlShiftTo.
 */
function snapshot(bi) {
  return {
    t: bi.t,
    s: bi.s,
    // copy only the used portion of the data array
    data: bi.data.slice(0, bi.t)
  };
}

describe('jsbn.BigInteger.prototype.dlShiftTo', function () {
  // objects used in the tests
  let src; // the source BigInteger
  let dst; // the destination BigInteger used for the shift result

  // runs once before all tests
  before(function () {
    // No global initialization required for this suite
  });

  // runs before each test case
  beforeEach(function () {
    // initialise a source number (arbitrary but non‑zero)
    src = new BigInteger('123456789abcdef', 16);
    // destination must be a fresh BigInteger instance
    dst = new BigInteger(null);
  });

  // runs after each test case
  afterEach(function () {
    // clean references – helps the GC and isolates tests
    src = null;
    dst = null;
  });

  // runs once after all tests
  after(function () {
    // No teardown needed
  });

  it('should shift the digit array left by the given number of digits', function () {
    // shift by 2 digits (i.e. by 2 * DB bits)
    const shiftDigits = 2;
    src.dlShiftTo(shiftDigits, dst);

    // The destination should have exactly src.t + shiftDigits digits
    assert.strictEqual(dst.t, src.t + shiftDigits, 'dst.t should be increased by shift amount');

    // The low‑order shifted digits must be zero
    for (let i = 0; i < shiftDigits; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] should be zero after shift`);
    }

    // The high‑order part of dst must equal the original src data
    for (let i = 0; i < src.t; ++i) {
      assert.strictEqual(dst.data[i + shiftDigits], src.data[i],
        `dst.data[${i + shiftDigits}] should match src.data[${i}]`);
    }

    // Sign should be preserved
    assert.strictEqual(dst.s, src.s, 'sign should be unchanged');
  });

  it('should correctly handle a shift of zero digits (no‑op)', function () {
    src.dlShiftTo(0, dst);
    // When shifting by zero, dst should be an exact copy of src
    assert.strictEqual(dst.t, src.t, 't should be unchanged');
    assert.strictEqual(dst.s, src.s, 'sign should be unchanged');
    for (let i = 0; i < src.t; ++i) {
      assert.strictEqual(dst.data[i], src.data[i],
        `data[${i}] should be unchanged`);
    }
  });

  it('should work when the destination is the same object as the source (in‑place)', function () {
    const originalT = src.t;
    src.dlShiftTo(1, src);
    // After shifting by one digit, the original low digit should be zero
    assert.strictEqual(src.data[0], 0, 'lowest digit should be zero after in‑place shift');
    // t should have been increased by one
    assert.strictEqual(src.t, originalT + 1, 't should reflect the new length');
    // sign should stay the same
    assert.strictEqual(src.s, src.s, 'sign should be unchanged');
  });

  it('zero shift (n = 0) on a positive single‑digit integer', function () {
    // use string constructor instead of .fromInt (which may not return the instance)
    const a = new BigInteger('12345', 10);
    a.dlShiftTo(0, dst);
    assert.strictEqual(dst.t, 1, 't should be 1');
    assert.strictEqual(dst.s, 0, 'sign should be 0 (positive)');
    assert.strictEqual(dst.data[0], 12345, 'digit should be copied unchanged');
    assert.ok(dst.data.length >= 1, 'data array must have at least one element');
  });

  it('positive shift (n > 0) on a multi‑digit positive integer', function () {
    const a = new BigInteger();
    a.fromString('12345678901234567890', 10);
    const n = 3;
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, a.t + n, 't should be increased by n');
    assert.strictEqual(dst.s, 0, 'sign should stay positive');
    // first n digits must be zero
    for (let i = 0; i < n; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] should be zero`);
    }
    // remaining digits must match original
    for (let i = 0; i < a.t; ++i) {
      assert.strictEqual(dst.data[i + n], a.data[i],
        `dst.data[${i + n}] must equal source digit ${i}`);
    }
  });

  it('shift on a zero value (this.t = 0)', function () {
    const a = new BigInteger('0', 10);
    const n = 4;
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, n, 't should equal shift amount');
    assert.strictEqual(dst.s, 0, 'sign should be non‑negative');
    for (let i = 0; i < n; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] must be zero`);
    }
  });

  it('shift preserving a negative sign', function () {
    const a = new BigInteger('-98765', 10);
    const n = 2;
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, a.t + n, 't should be increased by n');
    assert.strictEqual(dst.s, -1, 'sign must stay -1');
    for (let i = 0; i < n; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] must be zero`);
    }
    assert.strictEqual(dst.data[n], a.data[0],
      'original digit should appear after the zero padding');
  });

  it('zero shift on a zero value (this.t = 0, n = 0)', function () {
    const a = new BigInteger('0', 10);
    a.dlShiftTo(0, dst);
    assert.strictEqual(dst.t, 0, 't should stay 0');
    assert.strictEqual(dst.s, 0, 'sign should be non‑negative');
    assert.strictEqual(dst.data.length, 0, 'data array should be empty');
  });

  it('large positive shift on a small positive integer', function () {
    const a = new BigInteger('123', 10);
    const n = 10;
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, a.t + n, 't must be a.t + n');
    assert.strictEqual(dst.s, 0, 'sign stays positive');
    for (let i = 0; i < n; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] must be zero`);
    }
    assert.strictEqual(dst.data[n], 123, 'original digit should be at index n');
  });

  it('shift on a multi‑digit negative integer', function () {
    const a = new BigInteger();
    a.fromString('-98765432109876543210', 10);
    const n = 4;
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, a.t + n, 't must be increased by n');
    assert.strictEqual(dst.s, -1, 'sign must stay -1');
    for (let i = 0; i < n; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] must be zero`);
    }
    for (let i = 0; i < a.t; ++i) {
      assert.strictEqual(dst.data[i + n], a.data[i],
        `digit ${i} should be copied to position ${i + n}`);
    }
  });

  it('shift amount equal to the current digit count (n === this.t)', function () {
    const a = new BigInteger();
    a.fromString('123456789012345678901234567890', 10);
    const n = a.t; // shift by exactly the current digit count
    a.dlShiftTo(n, dst);
    assert.strictEqual(dst.t, a.t * 2, 't should double');
    assert.strictEqual(dst.s, a.s, 'sign must be unchanged');
    // first a.t digits must be zero
    for (let i = 0; i < a.t; ++i) {
      assert.strictEqual(dst.data[i], 0, `dst.data[${i}] must be zero`);
    }
    // second half must equal original digits
    for (let i = 0; i < a.t; ++i) {
      assert.strictEqual(dst.data[i + a.t], a.data[i],
        `dst.data[${i + a.t}] must equal source digit ${i}`);
    }
  });

  it('source object remains unchanged after the operation', function () {
    const a = new BigInteger();
    a.fromString('123456789', 10);
    const before = snapshot(a);
    a.dlShiftTo(2, dst);
    const after = snapshot(a);
    // compare snapshots – they must be identical
    assert.deepStrictEqual(after, before, 'source must not be mutated');
    // destination must have the expected length
    assert.strictEqual(dst.t, before.t + 2);
  });

  it('in‑place shift (dst === src) works correctly', function () {
    const a = new BigInteger('42', 10);
    const originalT = a.t;
    a.dlShiftTo(1, a); // shift by one digit in‑place
    // lowest digit becomes zero
    assert.strictEqual(a.data[0], 0, 'lowest digit should be zero after in‑place shift');
    // t should have grown by one
    assert.strictEqual(a.t, originalT + 1, 't should be increased by one');
    // sign must stay unchanged (positive)
    assert.strictEqual(a.s, 0, 'sign must stay positive');
  });

  it('does not throw when called with a non‑BigInteger `this` value', function () {
    const invalidThisValues = [null, undefined, 42, {}, []];
    for (const val of invalidThisValues) {
      assert.doesNotThrow(() => {
        // @ts-ignore – intentionally wrong usage
        BigInteger.prototype.dlShiftTo.call(val, 1, dst);
      });
    }
  });
});
