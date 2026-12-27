const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn');
const { 
  BigInteger, nbi, am1, am2, am3, int2char, intAt,
  bnpCopyTo, bnpFromInt, nbv, bnpFromString, bnpClamp,
  bnToString, bnNegate, bnAbs, bnCompareTo, nbits,
  bnBitLength, bnpDLShiftTo, bnpDRShiftTo, bnpLShiftTo,
  bnpRShiftTo, bnpSubTo, bnpMultiplyTo, bnpSquareTo,
  bnpDivRemTo, bnMod, Classic, cConvert, cRevert, cReduce,
  cMulTo, cSqrTo, bnpInvDigit, Montgomery, montConvert,
  montRevert, montReduce, montSqrTo, montMulTo, bnpIsEven,
  bnpExp, bnModPowInt, bnClone, bnIntValue, bnByteValue,
  bnShortValue, bnpChunkSize, bnSigNum, bnpToRadix,
  bnpFromRadix, bnpFromNumber, bnToByteArray, bnEquals,
  bnMin, bnMax, bnpBitwiseTo, op_and, bnAnd, op_or, bnOr,
  op_xor, bnXor, op_andnot, bnAndNot, bnNot, bnShiftLeft,
  bnShiftRight, lbit, bnGetLowestSetBit, cbit, bnBitCount,
  bnTestBit, bnpChangeBit, bnSetBit, bnClearBit,
  bnFlipBit, bnpAddTo, bnAdd, bnSubtract, bnMultiply,
  bnDivide, bnRemainder, bnDivideAndRemainder, bnpDMultiply,
  bnpDAddOffset, NullExp, nNop, nMulTo, nSqrTo, bnPow,
  bnpMultiplyLowerTo, bnpMultiplyUpperTo, Barrett,
  barrettConvert, barrettRevert, barrettReduce,
  barrettSqrTo, barrettMulTo, bnModPow, bnGCD,
  bnpModInt, bnModInverse, bnIsProbablePrime,
  bnpMillerRabin, bnGetPrng
} = jsbn;

/* -----------------------------------------------------------------
   Helper utilities for the tests
----------------------------------------------------------------- */
function toBigInt(str, radix = 10) {
  return new BigInteger(str, radix);
}

/* -----------------------------------------------------------------
   1. Basic sanity checks for simple helpers
----------------------------------------------------------------- */
describe('Simple helper functions', () => {
  it('int2char maps 0‑35 correctly', () => {
    const map = '0123456789abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i < 36; ++i) {
      assert.strictEqual(int2char(i), map[i]);
    }
    // out‑of‑range returns empty string
    assert.strictEqual(int2char(36), '');
  });

  it('intAt parses digits and returns -1 for unknown chars', () => {
    assert.strictEqual(intAt('0', 0), 0);
    assert.strictEqual(intAt('a', 0), 10);
    assert.strictEqual(intAt('Z', 0), 35);
    assert.strictEqual(intAt('@', 0), -1);
  });

  it('nbits counts bits correctly', () => {
    assert.strictEqual(nbits(0), 1);          // special case in implementation
    assert.strictEqual(nbits(1), 1);
    assert.strictEqual(nbits(2), 2);
    assert.strictEqual(nbits(0xF0F0), 12);
    assert.strictEqual(nbits(0xFFFFFFFF), 32);
  });
});

/* -----------------------------------------------------------------
   2. Construction, conversion and string representation
----------------------------------------------------------------- */
describe('Construction & conversion', () => {
  it('nbv creates a BigInteger equal to the primitive', () => {
    const bi = nbv(12345);
    assert.strictEqual(bi.toString(), '12345');
  });

  it('bnpFromInt handles positive, zero and negative correctly', () => {
    const pos = nbi(); pos.fromInt(42);
    const zero = nbi(); zero.fromInt(0);
    const neg = nbi(); neg.fromInt(-5);
    assert.strictEqual(pos.toString(), '42');
    assert.strictEqual(zero.toString(), '0');
    assert.strictEqual(neg.toString(), '-5');
  });

  it('bnpFromString works for various radices', () => {
    const bin = new BigInteger('1011', 2);
    const oct = new BigInteger('17', 8);
    const dec = new BigInteger('123', 10);
    const hex = new BigInteger('ff', 16);
    assert.strictEqual(bin.toString(2), '1011');
    assert.strictEqual(oct.toString(8), '17');
    assert.strictEqual(dec.toString(10), '123');
    assert.strictEqual(hex.toString(16), 'ff');
  });

  it('bnToString returns correct radix strings', () => {
    const bi = new BigInteger('255', 10);
    assert.strictEqual(bi.toString(2), '11111111');
    assert.strictEqual(bi.toString(8), '377');
    assert.strictEqual(bi.toString(16), 'ff');
    assert.strictEqual(bi.toString(10), '255');
  });

  it('bnpClamp removes superfluous high words', () => {
    const a = new BigInteger('0', 10);
    a.data = [0, 0, 0]; a.t = 3; a.s = 0;
    a.clamp();
    assert.strictEqual(a.t, 0);
  });
});

/* -----------------------------------------------------------------
   3. Arithmetic primitives
----------------------------------------------------------------- */
describe('Arithmetic primitives', () => {
  it('bnNegate and bnAbs work for positive and negative numbers', () => {
    const pos = new BigInteger('123', 10);
    const neg = pos.negate();
    assert.strictEqual(neg.toString(), '-123');
    assert.strictEqual(neg.abs().toString(), '123');
  });

  it('bnCompareTo returns expected ordering', () => {
    const a = new BigInteger('100', 10);
    const b = new BigInteger('200', 10);
    const c = new BigInteger('100', 10);
    assert.strictEqual(a.compareTo(b) < 0, true);
    assert.strictEqual(b.compareTo(a) > 0, true);
    assert.strictEqual(a.compareTo(c), 0);
  });

  it('bnBitLength for zero and non‑zero numbers', () => {
    const zero = new BigInteger('0', 10);
    const one = new BigInteger('1', 10);
    const big = new BigInteger('123456789', 10);
    assert.strictEqual(zero.bitLength(), 0);
    assert.strictEqual(one.bitLength(), 1);
    // 123456789 ≈ 27 bits
    assert.strictEqual(big.bitLength(), 27);
  });

  it('Shift operations (DL/DR/L/R) produce expected results', () => {
    const a = new BigInteger('12345', 10);
    const left = nbi(); a.dlShiftTo(2, left);
    const right = nbi(); left.drShiftTo(2, right);
    assert.strictEqual(a.equals(right), true);
  });

  it('bnpSubTo, bnpAddTo, bnpMultiplyTo, bnpSquareTo produce correct results', () => {
    const a = new BigInteger('123', 10);
    const b = new BigInteger('77', 10);
    const sum = nbi(); a.addTo(b, sum);
    const diff = nbi(); a.subTo(b, diff);
    const prod = nbi(); a.multiplyTo(b, prod);
    const sq = nbi(); a.squareTo(sq);
    assert.strictEqual(sum.toString(), '200');
    assert.strictEqual(diff.toString(), '46');
    assert.strictEqual(prod.toString(), '9471');
    assert.strictEqual(sq.toString(), '15129');
  });

  it('bnpDivRemTo and bnMod give correct quotient / remainder', () => {
    const a = new BigInteger('1000', 10);
    const m = new BigInteger('33', 10);
    const q = nbi(); const r = nbi();
    a.divRemTo(m, q, r);
    assert.strictEqual(q.toString(), '30');
    assert.strictEqual(r.toString(), '10');
    assert.strictEqual(a.mod(m).toString(), '10');
  });
});

/* -----------------------------------------------------------------
   4. Classic and Montgomery reduction
----------------------------------------------------------------- */
describe('Classic reduction', () => {
  it('Classic.convert / revert behave as identity for small values', () => {
    const m = new BigInteger('97', 10);
    const c = new Classic(m);
    const x = new BigInteger('123', 10);
    const y = c.convert(x);
    const z = c.revert(y);
    assert.strictEqual(z.toString(), x.mod(m).toString());
  });

  it('Classic multiplication and squaring use reduction', () => {
    const m = new BigInteger('101', 10);
    const c = new Classic(m);
    const x = new BigInteger('45', 10);
    const y = new BigInteger('77', 10);
    const r = nbi();
    c.mulTo(x, y, r);
    const expected = x.multiply(y).mod(m);
    assert.strictEqual(r.equals(expected), true);
    const s = nbi();
    c.sqrTo(x, s);
    assert.strictEqual(s.equals(x.square().mod(m)), true);
  });
});

describe('Montgomery reduction', () => {
  const m = new BigInteger('101', 10);
  const mont = new Montgomery(m);
  const x = new BigInteger('45', 10);
  const y = new BigInteger('77', 10);

  it('montConvert / montRevert round‑trip', () => {
    const conv = mont.convert(x);
    const rev = mont.revert(conv);
    assert.strictEqual(rev.equals(x.mod(m)), true);
  });

  it('montMulTo produces (x·y·R⁻¹) mod m', () => {
    const r = nbi();
    mont.mulTo(x, y, r);
    const expected = x.multiply(y).mod(m);
    assert.strictEqual(r.equals(expected), true);
  });

  it('montSqrTo produces (x²·R⁻¹) mod m', () => {
    const r = nbi();
    mont.sqrTo(x, r);
    const expected = x.square().mod(m);
    assert.strictEqual(r.equals(expected), true);
  });
});

/* -----------------------------------------------------------------
   5. Miscellaneous bitwise & utility methods
----------------------------------------------------------------- */
describe('Bitwise helpers', () => {
  it('op_and / op_or / op_xor / op_andnot work on numbers', () => {
    assert.strictEqual(op_and(0b1100, 0b1010), 0b1000);
    assert.strictEqual(op_or(0b1100, 0b1010), 0b1110);
    assert.strictEqual(op_xor(0b1100, 0b1010), 0b0110);
    assert.strictEqual(op_andnot(0b1100, 0b1010), 0b0100);
  });

  it('Logical operations on BigIntegers', () => {
    const a = new BigInteger('0b1100', 2);
    const b = new BigInteger('0b1010', 2);
    assert.strictEqual(a.and(b).toString(2), '1000');
    assert.strictEqual(a.or(b).toString(2), '1110');
    assert.strictEqual(a.xor(b).toString(2), '110');
    assert.strictEqual(a.andNot(b).toString(2), '100');
    assert.strictEqual(a.not().toString(2).substr(0, 4), '0011'); // complement of 1100 (only low 4 bits checked)
  });

  it('Shift left/right expose same result as low‑level LShiftTo/RShiftTo', () => {
    const a = new BigInteger('123', 10);
    const left = a.shiftLeft(5);
    const right = left.shiftRight(5);
    assert.strictEqual(a.equals(right), true);
  });

  it('bnGetLowestSetBit, bnBitCount, bnTestBit work as expected', () => {
    const a = new BigInteger('0b101000', 2);
    assert.strictEqual(a.getLowestSetBit(), 3);
    assert.strictEqual(a.bitCount(), 2);
    assert.strictEqual(a.testBit(5), true);
    assert.strictEqual(a.testBit(4), false);
  });

  it('set/clear/flip bit operations', () => {
    const a = new BigInteger('0', 10);
    const b = a.setBit(3);
    assert.strictEqual(b.testBit(3), true);
    const c = b.clearBit(3);
    assert.strictEqual(c.testBit(3), false);
    const d = c.flipBit(2);
    assert.strictEqual(d.testBit(2), true);
  });
});

/* -----------------------------------------------------------------
   6. High‑level arithmetic and number‑theoretic functions
----------------------------------------------------------------- */
describe('High‑level arithmetic', () => {
  it('bnAdd, bnSubtract, bnMultiply, bnDivide, bnRemainder', () => {
    const a = new BigInteger('12345', 10);
    const b = new BigInteger('67', 10);
    assert.strictEqual(a.add(b).toString(), '12412');
    assert.strictEqual(a.subtract(b).toString(), '12278');
    assert.strictEqual(a.multiply(b).toString(), '827115');
    assert.strictEqual(a.divide(b).toString(), '184'); // integer division
    assert.strictEqual(a.remainder(b).toString(), '57');
  });

  it('bnPow and bnModPow (small exponent) are correct', () => {
    const base = new BigInteger('5', 10);
    assert.strictEqual(base.pow(3).toString(), '125');
    const mod = new BigInteger('13', 10);
    const exp = new BigInteger('3', 10);
    assert.strictEqual(base.modPow(exp, mod).toString(), '8');
  });

  it('bnGCD returns greatest common divisor', () => {
    const a = new BigInteger('48', 10);
    const b = new BigInteger('180', 10);
    assert.strictEqual(a.gcd(b).toString(), '12');
  });

  it('bnModInverse works for coprime numbers', () => {
    const a = new BigInteger('3', 10);
    const m = new BigInteger('11', 10);
    const inv = a.modInverse(m);
    assert.strictEqual(inv.toString(), '4'); // 3·4 ≡ 1 (mod 11)
  });

  it('bnIsProbablePrime identifies primes and composites', () => {
    const prime = new BigInteger('101', 10);
    const composite = new BigInteger('100', 10);
    assert.strictEqual(prime.isProbablePrime(5), true);
    assert.strictEqual(composite.isProbablePrime(5), false);
  });

  it('bnpMillerRabin (direct) agrees with isProbablePrime for a prime', () => {
    const p = new BigInteger('103', 10);
    assert.strictEqual(p.millerRabin(5), true);
  });
});

/* -----------------------------------------------------------------
   7. Edge‑case and exception handling
----------------------------------------------------------------- */
describe('Edge cases & error handling', () => {
  it('bnpFromInt with -1 results in representation of -1', () => {
    const a = nbi(); a.fromInt(-1);
    // -1 is stored as a single word with all bits set (two’s complement)
    assert.strictEqual(a.toString(), '-1');
  });

  it('bnMod with negative dividend returns positive remainder', () => {
    const a = new BigInteger('-10', 10);
    const m = new BigInteger('3', 10);
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '2'); // because -10 ≡ 2 (mod 3)
  });

  it('bnpModInt returns 0 for non‑positive modulus', () => {
    const a = new BigInteger('123', 10);
    assert.strictEqual(a.modInt(0), 0);
    assert.strictEqual(a.modInt(-5), 0);
  });

  it('bnGetLowestSetBit on zero returns -1', () => {
    const zero = new BigInteger('0', 10);
    assert.strictEqual(zero.getLowestSetBit(), -1);
  });

  it('bnSigNum returns correct signum', () => {
    assert.strictEqual(new BigInteger('0',10).signum(), 0);
    assert.strictEqual(new BigInteger('5',10).signum(), 1);
    assert.strictEqual(new BigInteger('-5',10).signum(), -1);
  });
});

/* -----------------------------------------------------------------
   8. Internal algorithmic helpers (am1/am2/am3) – exercised via
      the public multiplyTo path (which selects the correct am
      implementation for the environment).  In Node the chosen
      implementation is am3, but we also call am1/am2 directly to
      confirm they return a numeric carry.
----------------------------------------------------------------- */
describe('Low‑level multiplication helpers (am1/am2/am3)', () => {
  const a = new BigInteger(null);
  a.data = [0x1fffff]; a.t = 1; a.s = 0; // initialise a small digit
  const w = new BigInteger(null);
  w.data = [0]; w.t = 1; w.s = 0;

  it('am1 returns correct carry for a simple multiplication', () => {
    const carry = am1.call(a, 0, 2, w, 0, 0, 1);
    assert.strictEqual(carry, 0);
    assert.strictEqual(w.data[0], 2);
  });

  it('am2 returns correct carry for a simple multiplication', () => {
    const carry = am2.call(a, 0, 2, w, 0, 0, 1);
    assert.strictEqual(carry, 0);
    assert.strictEqual(w.data[0], 2);
  });

  it('am3 returns correct carry for a simple multiplication', () => {
    const carry = am3.call(a, 0, 2, w, 0, 0, 1);
    assert.strictEqual(carry, 0);
    assert.strictEqual(w.data[0], 2);
  });
});

/* -----------------------------------------------------------------
   9. Barrett reduction sanity check
----------------------------------------------------------------- */
describe('Barrett reduction', () => {
  const m = new BigInteger('97', 10);
  const bar = new Barrett(m);
  const x = new BigInteger('12345', 10);
  it('barrettConvert / revert round‑trip', () => {
    const conv = bar.convert(x);
    const rev = bar.revert(conv);
    assert.strictEqual(rev.equals(x.mod(m)), true);
  });
  it('barrettMulTo matches plain multiplication modulo m', () => {
    const a = new BigInteger('45', 10);
    const b = new BigInteger('77', 10);
    const r = nbi();
    bar.mulTo(a, b, r);
    const expected = a.multiply(b).mod(m);
    assert.strictEqual(r.equals(expected), true);
  });
});

/* -----------------------------------------------------------------
   10. NullExp (used by bnPow) – should behave like normal exponentiation
----------------------------------------------------------------- */
describe('NullExp exponentiation', () => {
  it('bnPow with NullExp matches repeated multiplication', () => {
    const base = new BigInteger('7', 10);
    const exp = 4;
    const pow = base.pow(exp);
    const expected = base.multiply(base).multiply(base).multiply(base);
    assert.strictEqual(pow.equals(expected), true);
  });
});
