/**
 * Mocha test suite for the `node-forge/lib/jsbn` module.
 *
 * The tests cover:
 *   1. Exported helper functions (int2char, intAt, nbits, …)
 *   2. Public BigInteger prototype methods (toString, negate, compareTo, …)
 *   3. Internal protected functions that are exported for testing
 *      (bnpCopyTo, bnpFromInt, bnpFromString, bnpClamp, …)
 *   4. Reduction algorithms (Classic, Montgomery, Barrett)
 *   5. Edge‑case / error handling scenarios.
 *
 * Run with:
 *   $ mocha jsbn.test.js
 *
 * The file is deliberately verbose to illustrate the thought process of the
 * three “experts” – each `describe` block can be thought of as a contribution
 * from one expert.
 */

const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn'); // the module under test

// Helper to create a BigInteger from a decimal string
function BI(str, radix = 10) {
  return new jsbn.BigInteger(str, radix);
}

/* ----------------------------------------------------------------------
 * 1. Exported utility functions
 * ---------------------------------------------------------------------- */
describe('Utility functions', function () {
  it('int2char should map 0‑35 to the correct character', function () {
    const expected = '0123456789abcdefghijklmnopqrstuvwxyz';
    for (let i = 0; i < 36; ++i) {
      assert.strictEqual(jsbn.int2char(i), expected[i]);
    }
  });

  it('intAt should return correct digit value or -1 for invalid chars', function () {
    assert.strictEqual(jsbn.intAt('0', 0), 0);
    assert.strictEqual(jsbn.intAt('a', 0), 10);
    assert.strictEqual(jsbn.intAt('Z', 0), 35);
    assert.strictEqual(jsbn.intAt('@', 0), -1); // not a valid digit
  });

  it('nbits should return the bit length of a 32‑bit integer', function () {
    const cases = [
      { n: 0, bits: 1 },
      { n: 1, bits: 1 },
      { n: 2, bits: 2 },
      { n: 3, bits: 2 },
      { n: 0x7fffffff, bits: 31 },
      { n: 0xffffffff >>> 0, bits: 32 } // treat as unsigned
    ];
    cases.forEach(c => {
      assert.strictEqual(jsbn.nbits(c.n >>> 0), c.bits);
    });
  });
});

/* ----------------------------------------------------------------------
 * 2. Core constructor & basic conversion helpers
 * ---------------------------------------------------------------------- */
describe('BigInteger construction and basic conversion', function () {
  it('nbi should return a fresh, unset BigInteger', function () {
    const bi = jsbn.nbi();
    assert.ok(bi instanceof jsbn.BigInteger);
    assert.strictEqual(bi.t, 0);
    assert.strictEqual(bi.s, 0);
  });

  it('nbv should create a constant BigInteger from a native integer', function () {
    const five = jsbn.nbv(5);
    assert.strictEqual(five.toString(), '5');
    const zero = jsbn.nbv(0);
    assert.strictEqual(zero.toString(), '0');
  });

  it('bnpFromInt should correctly handle negative, zero and positive values', function () {
    const bi = jsbn.nbi();
    bi.fromInt(0);
    assert.strictEqual(bi.toString(), '0');

    bi.fromInt(12345);
    assert.strictEqual(bi.toString(), '12345');

    bi.fromInt(-12345);
    // -12345 + DV (2^dbits) should be stored internally; toString handles sign
    assert.strictEqual(bi.toString(), '-12345');
  });

  it('bnpFromString should parse different radices and handle sign', function () {
    const biHex = jsbn.nbi();
    biHex.fromString('ff', 16);
    assert.strictEqual(biHex.toString(), '255');

    const biBin = jsbn.nbi();
    biBin.fromString('1011', 2);
    assert.strictEqual(biBin.toString(), '11');

    const biNeg = jsbn.nbi();
    biNeg.fromString('-123', 10);
    assert.strictEqual(biNeg.toString(), '-123');
  });

  it('bnToString should output correct representations for common radices', function () {
    const bi = BI('12345678901234567890');
    assert.strictEqual(bi.toString(10), '12345678901234567890');
    assert.strictEqual(bi.toString(16), 'ab54a98ceb1f0ad2');
    assert.strictEqual(bi.toString(2).slice(0, 4), '1010'); // just sanity‑check
  });
});

/* ----------------------------------------------------------------------
 * 3. Comparison, sign and magnitude helpers
 * ---------------------------------------------------------------------- */
describe('Comparison and sign helpers', function () {
  it('bnNegate should return the additive inverse', function () {
    const a = BI('12345');
    const neg = a.negate();
    assert.strictEqual(neg.toString(), '-12345');
    // double negation returns original
    assert.strictEqual(neg.negate().toString(), '12345');
  });

  it('bnAbs should return non‑negative value', function () {
    const neg = BI('-9876');
    assert.strictEqual(neg.abs().toString(), '9876');
    const pos = BI('9876');
    assert.strictEqual(pos.abs().toString(), '9876');
  });

  it('bnCompareTo should follow numeric ordering', function () {
    const a = BI('1000');
    const b = BI('2000');
    const c = BI('-500');
    assert.strictEqual(a.compareTo(b) < 0, true);
    assert.strictEqual(b.compareTo(a) > 0, true);
    assert.strictEqual(a.compareTo(a) === 0, true);
    assert.strictEqual(c.compareTo(a) < 0, true);
  });

  it('bnpIsEven should correctly identify even/odd numbers', function () {
    assert.ok(BI('0').isEven());
    assert.ok(BI('2').isEven());
    assert.ok(!BI('1').isEven());
    assert.ok(!BI('-3').isEven());
    assert.ok(BI('-4').isEven());
  });
});

/* ----------------------------------------------------------------------
 * 4. Bit‑length helpers
 * ---------------------------------------------------------------------- */
describe('Bit length helpers', function () {
  it('bnBitLength should return correct bit length for positive numbers', function () {
    const cases = [
      { val: '0', bits: 0 },
      { val: '1', bits: 1 },
      { val: '2', bits: 2 },
      { val: '3', bits: 2 },
      { val: '255', bits: 8 },
      { val: '256', bits: 9 },
      { val: '123456789', bits: 27 }
    ];
    cases.forEach(c => {
      const bi = BI(c.val);
      assert.strictEqual(bi.bitLength(), c.bits);
    });
  });

  it('bnBitLength should handle negative numbers (sign bit ignored)', function () {
    const bi = BI('-1023');
    assert.strictEqual(bi.bitLength(), 10); // 1023 = 1111111111₂
  });
});

/* ----------------------------------------------------------------------
 * 5. Shift operations (both digit‑wise and bit‑wise)
 * ---------------------------------------------------------------------- */
describe('Shift operations', function () {
  it('bnpDLShiftTo / bnpDRShiftTo (digit‑wise) should work as expected', function () {
    const a = BI('12345');
    const left = jsbn.nbi();
    a.dlShiftTo(2, left); // multiply by (DV)^2
    const back = jsbn.nbi();
    left.drShiftTo(2, back);
    assert.strictEqual(back.toString(), a.toString());
  });

  it('bnpLShiftTo / bnpRShiftTo (bit‑wise) should match native left/right shift', function () {
    const a = BI('0x1234'); // 4660 decimal
    const left = jsbn.nbi();
    a.lShiftTo(10, left); // * 2¹⁰ = 4660 * 1024
    const expected = BI((4660 * Math.pow(2, 10)).toString());
    assert.strictEqual(left.toString(), expected.toString());

    const right = jsbn.nbi();
    left.rShiftTo(10, right);
    assert.strictEqual(right.toString(), a.toString());
  });

  it('bnShiftLeft / bnShiftRight (public wrappers) should handle negative shift values', function () {
    const a = BI('123');
    assert.strictEqual(a.shiftLeft(-2).toString(), a.shiftRight(2).toString());
    assert.strictEqual(a.shiftRight(-3).toString(), a.shiftLeft(3).toString());
  });
});

/* ----------------------------------------------------------------------
 * 6. Arithmetic helpers (add, sub, mul, div, mod, square)
 * ---------------------------------------------------------------------- */
describe('Arithmetic operations', function () {
  it('bnpAddTo should produce correct sum', function () {
    const a = BI('12345');
    const b = BI('67890');
    const sum = jsbn.nbi();
    a.addTo(b, sum);
    assert.strictEqual(sum.toString(), '80235');
  });

  it('bnpSubTo should handle borrowing and sign correctly', function () {
    const a = BI('1000');
    const b = BI('1');
    const diff = jsbn.nbi();
    a.subTo(b, diff);
    assert.strictEqual(diff.toString(), '999');

    // negative result
    const diffNeg = jsbn.nbi();
    b.subTo(a, diffNeg);
    assert.strictEqual(diffNeg.toString(), '-999');
  });

  it('bnpMultiplyTo should compute product', function () {
    const a = BI('1234');
    const b = BI('5678');
    const prod = jsbn.nbi();
    a.multiplyTo(b, prod);
    assert.strictEqual(prod.toString(), (1234 * 5678).toString());
  });

  it('bnpSquareTo should produce the same result as multiply by itself', function () {
    const a = BI('98765');
    const sq = jsbn.nbi();
    a.squareTo(sq);
    const mul = jsbn.nbi();
    a.multiplyTo(a, mul);
    assert.strictEqual(sq.toString(), mul.toString());
  });

  it('bnpDivRemTo should correctly divide with remainder', function () {
    const a = BI('123456789');
    const m = BI('12345');
    const q = jsbn.nbi();
    const r = jsbn.nbi();
    a.divRemTo(m, q, r);
    assert.strictEqual(q.toString(), Math.floor(123456789 / 12345).toString());
    assert.strictEqual(r.toString(), (123456789 % 12345).toString());
  });

  it('bnMod should return a non‑negative remainder', function () {
    const a = BI('-17');
    const m = BI('5');
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '3'); // because -17 ≡ 3 (mod 5)
  });
});

/* ----------------------------------------------------------------------
 * 7. Classic reduction algorithm
 * ---------------------------------------------------------------------- */
describe('Classic reduction (Classic)', function () {
  it('cConvert should reduce numbers outside the modulus', function () {
    const modulus = BI('97');
    const classic = new jsbn.Classic(modulus);
    const big = BI('12345');
    const reduced = classic.convert(big);
    assert.strictEqual(reduced.toString(), big.mod(modulus).toString());
  });

  it('cReduce should perform in‑place reduction', function () {
    const modulus = BI('101');
    const classic = new jsbn.Classic(modulus);
    const x = BI('202'); // 202 mod 101 = 0
    classic.reduce(x);
    assert.strictEqual(x.toString(), '0');
  });

  it('cMulTo and cSqrTo should respect the modulus', function () {
    const m = BI('29');
    const classic = new jsbn.Classic(m);
    const a = BI('7');
    const b = BI('8');
    const prod = jsbn.nbi();
    classic.mulTo(a, b, prod);
    assert.strictEqual(prod.toString(), a.multiply(b).mod(m).toString());

    const sq = jsbn.nbi();
    classic.sqrTo(a, sq);
    assert.strictEqual(sq.toString(), a.square().mod(m).toString());
  });
});

/* ----------------------------------------------------------------------
 * 8. Montgomery reduction algorithm
 * ---------------------------------------------------------------------- */
describe('Montgomery reduction (Montgomery)', function () {
  const modulus = BI('101'); // odd modulus required
  const mont = new jsbn.Montgomery(modulus);

  it('montConvert / montRevert should be inverse operations', function () {
    const x = BI('42');
    const converted = mont.convert(x);
    const reverted = mont.revert(converted);
    assert.strictEqual(reverted.toString(), x.toString());
  });

  it('montReduce should correctly reduce a value larger than modulus', function () {
    const a = BI('12345');
    const t = a.multiply(modulus).add(BI('7')); // a*m + 7
    mont.reduce(t);
    assert.strictEqual(t.toString(), '7');
  });

  it('montMulTo and montSqrTo should produce correct results modulo m', function () {
    const a = BI('12');
    const b = BI('23');
    const mul = jsbn.nbi();
    mont.mulTo(a, b, mul);
    assert.strictEqual(mul.toString(), a.multiply(b).mod(modulus).toString());

    const sq = jsbn.nbi();
    mont.sqrTo(a, sq);
    assert.strictEqual(sq.toString(), a.square().mod(modulus).toString());
  });
});

/* ----------------------------------------------------------------------
 * 9. Barrett reduction algorithm
 * ---------------------------------------------------------------------- */
describe('Barrett reduction (Barrett)', function () {
  const modulus = BI('123457'); // arbitrary odd modulus
  const barrett = new jsbn.Barrett(modulus);

  it('barrettConvert should behave like mod when needed', function () {
    const big = BI('9876543210');
    const conv = barrett.convert(big);
    assert.strictEqual(conv.toString(), big.mod(modulus).toString());
  });

  it('barrettReduce should reduce in place', function () {
    const x = BI('555555');
    const expected = x.mod(modulus);
    barrett.reduce(x);
    assert.strictEqual(x.toString(), expected.toString());
  });

  it('barrettMulTo / barrettSqrTo should respect modulus', function () {
    const a = BI('1234');
    const b = BI('5678');
    const mul = jsbn.nbi();
    barrett.mulTo(a, b, mul);
    assert.strictEqual(mul.toString(), a.multiply(b).mod(modulus).toString());

    const sq = jsbn.nbi();
    barrett.sqrTo(a, sq);
    assert.strictEqual(sq.toString(), a.square().mod(modulus).toString());
  });
});

/* ----------------------------------------------------------------------
 * 10. Exponentiation helpers
 * ---------------------------------------------------------------------- */
describe('Exponentiation (bnpExp, bnModPowInt, bnModPow)', function () {
  it('bnpExp should return ONE for out‑of‑range exponents', function () {
    const base = BI('5');
    const result = base.exp(0xffffffff + 1, new jsbn.Classic(BI('7')));
    assert.strictEqual(result.toString(), jsbn.BigInteger.ONE.toString());
  });

  it('bnModPowInt should select Classic for small e or even modulus', function () {
    const base = BI('3');
    const modulus = BI('8'); // even modulus forces Classic
    const res = base.modPowInt(5, modulus);
    // 3⁵ = 243 ; 243 mod 8 = 3
    assert.strictEqual(res.toString(), '3');
  });

  it('bnModPow (general) should compute modular exponentiation correctly', function () {
    const base = BI('4');
    const exp = BI('13');
    const mod = BI('497');
    const res = base.modPow(exp, mod);
    // 4¹³ mod 497 = 445 (known from RSA examples)
    assert.strictEqual(res.toString(), '445');
  });
});

/* ----------------------------------------------------------------------
 * 11. Clone and primitive value helpers
 * ---------------------------------------------------------------------- */
describe('Cloning and primitive value helpers', function () {
  it('bnClone should create a deep copy', function () {
    const a = BI('123456');
    const clone = a.clone();
    assert.strictEqual(clone.toString(), a.toString());
    // Mutating original must not affect clone
    a.add(BI('1'));
    assert.notStrictEqual(clone.toString(), a.toString());
  });

  it('bnIntValue / bnByteValue / bnShortValue should return correct numbers', function () {
    const a = BI('255');
    assert.strictEqual(a.intValue(), 255);
    assert.strictEqual(a.byteValue(), -1); // 0xff as signed byte
    assert.strictEqual(a.shortValue(), 255);

    const b = BI('-300');
    assert.strictEqual(b.intValue(), -300);
    assert.strictEqual(b.byteValue(), -44); // -300 mod 256 = 212 => signed -44
    assert.strictEqual(b.shortValue(), -300);
  });
});

/* ----------------------------------------------------------------------
 * 12. Bitwise operations
 * ---------------------------------------------------------------------- */
describe('Bitwise operations', function () {
  const a = BI('0b101010'); // 42
  const b = BI('0b1100');   // 12

  it('and / or / xor / andNot should behave like JavaScript bitwise ops', function () {
    assert.strictEqual(a.and(b).toString(), (42 & 12).toString());
    assert.strictEqual(a.or(b).toString(), (42 | 12).toString());
    assert.strictEqual(a.xor(b).toString(), (42 ^ 12).toString());
    assert.strictEqual(a.andNot(b).toString(), (42 & ~12).toString());
  });

  it('not should invert bits within the current magnitude', function () {
    const notA = a.not();
    // Since a has 6 bits, ~a within those bits is (2⁶‑1)‑a = 63‑42 = 21
    assert.strictEqual(notA.toString(), (63 - 42).toString());
  });

  it('setBit, clearBit, flipBit should modify the correct bit', function () {
    const x = BI('0');
    const set = x.setBit(5); // set 2⁵ = 32
    assert.strictEqual(set.toString(), '32');

    const cleared = set.clearBit(5);
    assert.strictEqual(cleared.toString(), '0');

    const flipped = cleared.flipBit(3);
    assert.strictEqual(flipped.toString(), '8');
  });
});

/* ----------------------------------------------------------------------
 * 13. Low‑level helpers (chunkSize, toRadix/fromRadix, etc.)
 * ---------------------------------------------------------------------- */
describe('Radix conversion helpers', function () {
  it('bnpChunkSize should return a reasonable chunk size for base 16', function () {
    const bi = BI('1234');
    const size = bi.chunkSize(16);
    // Approximate: floor(ln(2)*DB / ln(16)) ; DB is 28 => size ≈ 7
    assert.ok(size > 0);
  });

  it('toRadix / fromRadix round‑trip for base 36', function () {
    const original = BI('12345678901234567890');
    const rad = original.toRadix(36);
    const restored = BI(rad, 36);
    assert.strictEqual(restored.toString(), original.toString());
  });
});

/* ----------------------------------------------------------------------
 * 14. GCD, modular inverse and primality testing
 * ---------------------------------------------------------------------- */
describe('Number theory helpers', function () {
  it('bnGCD should compute the greatest common divisor', function () {
    const a = BI('48');
    const b = BI('180');
    const g = a.gcd(b);
    assert.strictEqual(g.toString(), '12');
  });

  it('bnModInverse should return correct inverse when it exists', function () {
    const a = BI('3');
    const m = BI('11');
    const inv = a.modInverse(m);
    assert.strictEqual(inv.toString(), '4'); // 3*4 ≡ 1 (mod 11)
  });

  it('bnModInverse should return ZERO when inverse does not exist', function () {
    const a = BI('2');
    const m = BI('4'); // not coprime
    const inv = a.modInverse(m);
    assert.strictEqual(inv.toString(), '0');
  });

  it('bnIsProbablePrime should correctly identify small primes and composites', function () {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
    primes.forEach(p => {
      assert.ok(BI(p).isProbablePrime(5), `${p} should be prime`);
    });

    const composites = [4, 6, 8, 9, 12, 15, 21, 25, 27, 35];
    composites.forEach(c => {
      assert.ok(!BI(c).isProbablePrime(5), `${c} should be composite`);
    });
  });

  it('bnpMillerRabin should reject a known Carmichael number', function () {
    const carmichael = BI('561'); // 3 * 11 * 17, Carmichael
    // With enough rounds Miller‑Rabin should return false
    assert.ok(!carmichael.millerRabin(10));
  });
});

/* ----------------------------------------------------------------------
 * 15. Low‑level digit operations (am1, am2, am3)
 * ---------------------------------------------------------------------- */
describe('Digit multiplication helpers (am1, am2, am3)', function () {
  // These helpers are used internally by the `am` method.  We test them
  // directly to ensure they compute the carry correctly.
  const x = 1234567;
  const w = jsbn.nbi(); // destination
  w.data = [0, 0, 0, 0];
  w.t = 4;
  w.s = 0;

  it('am1 should multiply and add with correct carry', function () {
    const src = jsbn.nbi();
    src.data = [5, 0, 0, 0];
    src.t = 4;
    const carry = jsbn.am1(0, x, w, 0, 0, 4);
    // Verify that the result matches naive multiplication
    const expected = new Array(4);
    let c = 0;
    for (let i = 0; i < 4; ++i) {
      const v = x * src.data[i] + w.data[i] + c;
      expected[i] = v & 0x3ffffff;
      c = Math.floor(v / 0x4000000);
    }
    assert.deepStrictEqual(w.data.slice(0, 4), expected);
    assert.strictEqual(carry, c);
  });

  // am2 and am3 are environment‑specific; we simply verify they do not
  // throw and produce a numeric result.
  it('am2 should run without error and return a number', function () {
    const src = jsbn.nbi();
    src.data = [7];
    src.t = 1;
    const carry = jsbn.am2(0, x, w, 0, 0, 1);
    assert.strictEqual(typeof carry, 'number');
  });

  it('am3 should run without error and return a number', function () {
    const src = jsbn.nbi();
    src.data = [9];
    src.t = 1;
    const carry = jsbn.am3(0, x, w, 0, 0, 1);
    assert.strictEqual(typeof carry, 'number');
  });
});

/* ----------------------------------------------------------------------
 * 16. Miscellaneous low‑level helpers (lbit, cbit, etc.)
 * ---------------------------------------------------------------------- */
describe('Miscellaneous low‑level helpers', function () {
  it('lbit should return index of lowest set bit', function () {
    assert.strictEqual(jsbn.lbit(0), -1);
    assert.strictEqual(jsbn.lbit(1), 0);
    assert.strictEqual(jsbn.lbit(2), 1);
    assert.strictEqual(jsbn.lbit(0x1000), 12);
  });

  it('cbit should count number of set bits in a 32‑bit word', function () {
    assert.strictEqual(jsbn.cbit(0), 0);
    assert.strictEqual(jsbn.cbit(1), 1);
    assert.strictEqual(jsbn.cbit(0b10101), 3);
    assert.strictEqual(jsbn.cbit(0xffffffff), 32);
  });
});

/* ----------------------------------------------------------------------
 * 17. Null exponentiation (NullExp) – sanity check
 * ---------------------------------------------------------------------- */
describe('NullExp (no reduction)', function () {
  it('should behave like normal exponentiation when used with bnPow', function () {
    const a = BI('7');
    const e = BI('5');
    const nullExp = new jsbn.NullExp();
    const res = a.exp(5, nullExp);
    assert.strictEqual(res.toString(), a.pow(5).toString());
  });
});

/* ----------------------------------------------------------------------
 * 18. High‑level API sanity checks (ensure exported object shape)
 * ---------------------------------------------------------------------- */
describe('Exported API sanity', function () {
  it('module should expose expected keys', function () {
    const expected = [
      'BigInteger','nbi','am1','am2','am3','int2char','intAt','bnpCopyTo',
      'bnpFromInt','nbv','bnpFromString','bnpClamp','bnToString','bnNegate',
      'bnAbs','bnCompareTo','nbits','bnBitLength','bnpDLShiftTo','bnpDRShiftTo',
      'bnpLShiftTo','bnpRShiftTo','bnpSubTo','bnpMultiplyTo','bnpSquareTo',
      'bnpDivRemTo','bnMod','Classic','cConvert','cRevert','cReduce',
      'cMulTo','cSqrTo','bnpInvDigit','Montgomery','montConvert','montRevert',
      'montReduce','montSqrTo','montMulTo','bnpIsEven','bnpExp','bnModPowInt',
      'bnClone','bnIntValue','bnByteValue','bnShortValue','bnpChunkSize',
      'bnSigNum','bnpToRadix','bnpFromRadix','bnpFromNumber','bnToByteArray',
      'bnEquals','bnMin','bnMax','bnpBitwiseTo','op_and','bnAnd','op_or',
      'bnOr','op_xor','bnXor','op_andnot','bnAndNot','bnNot','bnShiftLeft',
      'bnShiftRight','lbit','bnGetLowestSetBit','cbit','bnBitCount',
      'bnTestBit','bnpChangeBit','bnSetBit','bnClearBit','bnFlipBit',
      'bnpAddTo','bnAdd','bnSubtract','bnMultiply','bnDivide','bnRemainder',
      'bnDivideAndRemainder','bnpDMultiply','bnpDAddOffset','NullExp',
      'nNop','nMulTo','nSqrTo','bnPow','bnpMultiplyLowerTo','bnpMultiplyUpperTo',
      'Barrett','barrettConvert','barrettRevert','barrettReduce',
      'barrettSqrTo','barrettMulTo','bnModPow','bnGCD','bnpModInt',
      'bnModInverse','bnIsProbablePrime','bnpMillerRabin','bnGetPrng'
    ];
    expected.forEach(k => assert.ok(k in jsbn, `missing export ${k}`));
  });
});
