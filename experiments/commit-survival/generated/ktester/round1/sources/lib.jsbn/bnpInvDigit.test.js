const assert = require('assert');
const node_forge = require('node-forge');

const forge = require('node-forge');
const BigInteger = forge.jsbn.BigInteger;

// Helper to compute the expected value of invDigit for an odd integer x
function expectedInvDigit(x, DV) {
  // Compute modular inverse of x modulo DV (x is odd, DV is a power of two)
  // Using extended Euclidean algorithm (works with JS safe integers because DV = 2^28)
  let a = x, m = DV;
  let m0 = m, y = 0, inv = 1;

  while (a > 1) {
    const q = Math.floor(a / m);
    const t = m;

    // m is remainder now, process same as Euclid's algo
    m = a % m;
    a = t;
    const tmp = y;
    y = inv - q * y;
    inv = tmp;
  }

  // Make sure inv is positive
  if (inv < 0) inv += m0;

  // The method returns the *negative* inverse modulo DV
  // i.e. (-inv) mod DV == DV - inv (since inv > 0)
  return DV - inv;
}

describe('jsbn.BigInteger.prototype.invDigit', function () {
  // Retrieve the modulus value used by the implementation (2^dbits)
  const DV = node_forge.jsbn.BigInteger.prototype.DV;

  it('should return 0 for a zero BigInteger (t < 1)', function () {
    const bi = new node_forge.jsbn.BigInteger('0', 10);
    const result = bi.invDigit();
    assert.strictEqual(result, 0);
  });

  it('should return 0 for an even BigInteger', function () {
    const bi = new node_forge.jsbn.BigInteger('2', 10);
    const result = bi.invDigit();
    assert.strictEqual(result, 0);
  });

  it('should return the correct negative inverse for odd values (1)', function () {
    const bi = new node_forge.jsbn.BigInteger('1', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(1, DV);
    assert.strictEqual(result, expected);
  });

  it('should return the correct negative inverse for odd values (3)', function () {
    const bi = new node_forge.jsbn.BigInteger('3', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(3, DV);
    assert.strictEqual(result, expected);
  });

  it('should return the correct negative inverse for odd values (5)', function () {
    const bi = new node_forge.jsbn.BigInteger('5', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(5, DV);
    assert.strictEqual(result, expected);
  });

  it('should return the correct negative inverse for a larger odd value (12345)', function () {
    const bi = new node_forge.jsbn.BigInteger('12345', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(12345, DV);
    assert.strictEqual(result, expected);
  });

  it('should always return a value in the range [0, DV)', function () {
    const odds = [1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095];
    odds.forEach(num => {
      const bi = new node_forge.jsbn.BigInteger(String(num), 10);
      const result = bi.invDigit();
      assert.ok(result >= 0 && result < DV, `Result ${result} out of range for ${num}`);
    });
  });

  it('Zero‑length bigint (t == 0) → returns 0', function () {
    // `BigInteger.ZERO` has t == 0
    const bi = BigInteger.ZERO;
    const result = bi.invDigit();
    assert.strictEqual(result, 0);
  });

  it('Even digit (2) → returns 0', function () {
    const bi = new BigInteger('2', 10);
    const result = bi.invDigit();
    assert.strictEqual(result, 0);
  });

  it('Odd digit 1 → returns DV‑1', function () {
    const bi = new BigInteger('1', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(1, DV);
    assert.strictEqual(result, expected);
  });

  it('Odd digit 3 → returns negative inverse of 3', function () {
    const bi = new BigInteger('3', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(3, DV);
    assert.strictEqual(result, expected);
  });

  it('Odd digit 5 → returns negative inverse of 5', function () {
    const bi = new BigInteger('5', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(5, DV);
    assert.strictEqual(result, expected);
  });

  it('Larger odd value 12345 → returns correct negative inverse', function () {
    const bi = new BigInteger('12345', 10);
    const result = bi.invDigit();
    const expected = expectedInvDigit(12345, DV);
    assert.strictEqual(result, expected);
  });

  it('Result is always within [0, DV)', function () {
    const odds = [1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095];
    odds.forEach(num => {
      const bi = new BigInteger(String(num), 10);
      const result = bi.invDigit();
      assert.ok(
        result >= 0 && result < DV,
        `Result ${result} out of range for ${num}`
      );
    });
  });

  it('LS digit 3 (odd), higher digit ignored → correct negative inverse', function () {
    const b = new BigInteger(null);
    b.DV = 1 << 28;
    b.DB = 28;
    b.t = 2;
    b.data[0] = 3;          // least‑significant digit (odd)
    b.data[1] = 0xdeadbe;   // higher digit – should be ignored
    const result = b.invDigit();
    const expected = expectedInvDigit(3, b.DV);
    assert.strictEqual(result, expected);
  });

  it('LS digit 2 (even) → returns 0 even though higher digit is odd', function () {
    const b = new BigInteger(null);
    b.DV = 1 << 28;
    b.DB = 28;
    b.t = 2;
    b.data[0] = 2;          // even LS digit
    b.data[1] = 3;          // odd higher digit (ignored)
    const result = b.invDigit();
    assert.strictEqual(result, 0);
  });

  it('fromInt(-3) → works on two‑s complement representation', function () {
    const b = new BigInteger(null);
    b.DV = 1 << 28;
    b.DB = 28;
    b.fromInt(-3); // stores DV-3 in data[0]
    const result = b.invDigit();
    const expected = expectedInvDigit(b.data[0], b.DV);
    assert.strictEqual(result, expected);
  });

  it('DB=2, DV=4, LS digit 1 → returns DV‑1 (3)', function () {
    const b = new BigInteger(null);
    b.DB = 2;
    b.DV = 1 << 2; // 4
    b.t = 1;
    b.data[0] = 1;
    const result = b.invDigit();
    const expected = expectedInvDigit(1, b.DV);
    assert.strictEqual(result, expected);
  });

  it('DB=2, DV=4, LS digit 3 → returns DV‑inv(3) = 1', function () {
    const b = new BigInteger(null);
    b.DB = 2;
    b.DV = 1 << 2; // 4
    b.t = 1;
    b.data[0] = 3;
    const result = b.invDigit();
    const expected = expectedInvDigit(3, b.DV);
    assert.strictEqual(result, expected);
  });

  // Updated expectations: the implementation throws a TypeError when called with
  // a null or undefined `this` value because it tries to access `this.data[0]`.
  // The test now asserts that a TypeError is thrown.
  it('Calling with null context → throws TypeError', function () {
    assert.throws(
      () => {
        BigInteger.prototype.invDigit.call(null);
      },
      TypeError
    );
  });

  it('Calling with undefined context → throws TypeError', function () {
    assert.throws(
      () => {
        BigInteger.prototype.invDigit.call(undefined);
      },
      TypeError
    );
  });

  it('Plain object missing `data` array → TypeError', function () {
    const o = { t: 1, DV: 1 << 28, DB: 28 };
    assert.throws(
      () => {
        BigInteger.prototype.invDigit.call(o);
      },
      TypeError
    );
  });

  it('Object missing `DV` property → returns 0 (no TypeError)', function () {
    const o = { t: 1, data: [2], DB: 28 };
    const result = BigInteger.prototype.invDigit.call(o);
    assert.strictEqual(result, 0);
  });
});
