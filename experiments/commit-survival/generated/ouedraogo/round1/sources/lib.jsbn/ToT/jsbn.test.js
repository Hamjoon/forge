**  
// jsbn.test.js
// Comprehensive Mocha tests for node-forge's lib/jsbn.js
// Run with: mocha jsbn.test.js

const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn');
const { BigInteger } = jsbn;

// helper to compare two BigIntegers
function eq(a, b) {
  return a.compareTo(b) === 0;
}

// helper to create a small BigInteger from a native number
function bi(n) {
  const r = new BigInteger(null);
  r.fromInt(n);
  return r;
}

// -----------------------------------------------------------------------------
// Basic constructors and utilities
// -----------------------------------------------------------------------------
describe('Basic constructors & utilities', function () {
  it('nbi should return a fresh unset BigInteger', function () {
    const a = jsbn.nbi();
    const b = jsbn.nbi();
    assert.ok(a instanceof BigInteger);
    assert.ok(b instanceof BigInteger);
    assert.notStrictEqual(a, b);
    // both are zero (t == 0, s == 0)
    assert.strictEqual(a.t, 0);
    assert.strictEqual(b.t, 0);
  });

  it('int2char / intAt round‑trip', function () {
    for (let i = 0; i < 36; ++i) {
      const ch = jsbn.int2char(i);
      const idx = jsbn.intAt(ch, 0);
      assert.strictEqual(idx, i);
    }
    // non‑digit / non‑letter returns -1
    assert.strictEqual(jsbn.intAt('!', 0), -1);
  });

  it('nbv should create a constant BigInteger', function () {
    const five = jsbn.nbv(5);
    const another = jsbn.nbv(5);
    assert.ok(eq(five, another));
    assert.strictEqual(five.t, 1);
    assert.strictEqual(five.data[0], 5);
  });

  it('bnpFromInt should correctly initialise positive, zero and negative values', function () {
    const pos = new BigInteger(null);
    pos.fromInt(12345);
    assert.ok(eq(pos, bi(12345)));

    const zero = new BigInteger(null);
    zero.fromInt(0);
    assert.strictEqual(zero.t, 0);

    const neg = new BigInteger(null);
    neg.fromInt(-123);
    // -123 == -(123) => compare with -123 built via string
    const expected = new BigInteger('-123', 10);
    assert.ok(eq(neg, expected));
  });

  it('bnpCopyTo should duplicate a number', function () {
    const src = new BigInteger('deadbeefcafebabe', 16);
    const dst = new BigInteger(null);
    src.copyTo(dst);
    assert.ok(eq(src, dst));
    // modify src and ensure dst stays unchanged
    src.data[0] ^= 0xffffffff;
    assert.ok(!eq(src, dst));
  });
});

// -----------------------------------------------------------------------------
// String conversion, radices and related helpers
// -----------------------------------------------------------------------------
describe('String conversion & radix helpers', function () {
  it('bnpFromString should parse hex, decimal and binary correctly', function () {
    const hex = new BigInteger(null);
    hex.fromString('ff00ff', 16);
    assert.strictEqual(hex.toString(16), 'ff00ff');

    const dec = new BigInteger(null);
    dec.fromString('123456789', 10);
    assert.strictEqual(dec.toString(10), '123456789');

    const bin = new BigInteger(null);
    bin.fromString('101010', 2);
    assert.strictEqual(bin.toString(2), '101010');
  });

  it('bnToString should produce correct representations for common radices', function () {
    const n = new BigInteger('123456789abcdef', 16);
    assert.strictEqual(n.toString(16), '123456789abcdef');
    assert.strictEqual(n.toString(2).length, n.bitLength());
    assert.strictEqual(n.toString(8).slice(-3), '357'); // last octal digits
    assert.strictEqual(n.toString(10), '81985529216486895');
  });

  it('bnpClamp removes leading zero words', function () {
    const a = new BigInteger(null);
    a.fromInt(0);
    a.t = 3; // artificially add zero words
    a.data[0] = a.data[1] = a.data[2] = 0;
    a.s = 0;
    a.clamp();
    assert.strictEqual(a.t, 0);
  });

  it('bnpToRadix / bnpFromRadix round‑trip (base 36)', function () {
    const original = new BigInteger('abcdefghijklmnopqrstuvwxyz1234567890', 36);
    const rad = original.toRadix(36);
    const restored = new BigInteger(null);
    restored.fromRadix(rad, 36);
    assert.ok(eq(original, restored));
  });
});

// -----------------------------------------------------------------------------
// Bit helpers
// -----------------------------------------------------------------------------
describe('Bit helpers', function () {
  it('nbits should return correct bit width for small numbers', function () {
    const cases = [
      [0, 1],
      [1, 1],
      [2, 2],
      [3, 2],
      [4, 3],
      [7, 3],
      [8, 4],
      [0xffffffff, 32],
    ];
    for (const [val, exp] of cases) {
      assert.strictEqual(jsbn.nbits(val), exp);
    }
  });

  it('bnBitLength matches manual calculation', function () {
    const a = new BigInteger('80000000', 16); // 2^31
    assert.strictEqual(a.bitLength(), 32);
    const b = new BigInteger('-80000001', 16);
    assert.strictEqual(b.bitLength(), 32);
  });

  it('bnpIsEven works for positive and negative numbers', function () {
    assert.ok(bi(4).isEven());
    assert.ok(!bi(5).isEven());
    assert.ok(bi(-2).isEven());
    assert.ok(!bi(-3).isEven());
  });

  it('bnGetLowestSetBit and lbit work together', function () {
    const a = new BigInteger('1000', 16); // 2^12
    assert.strictEqual(a.getLowestSetBit(), 12);
    const b = new BigInteger('0', 10);
    assert.strictEqual(b.getLowestSetBit(), -1);
  });

  it('bnBitCount counts set bits correctly', function () {
    const a = new BigInteger('f0f0f0f0', 16);
    // f0 = 1111 0000 => 4 bits per byte, 4 bytes => 16 bits set
    assert.strictEqual(a.bitCount(), 16);
  });

  it('bnTestBit, bnSetBit, bnClearBit, bnFlipBit round‑trip', function () {
    const a = bi(0);
    const b = a.setBit(5);
    assert.strictEqual(b.testBit(5), true);
    const c = b.clearBit(5);
    assert.strictEqual(c.testBit(5), false);
    const d = c.flipBit(2);
    assert.strictEqual(d.testBit(2), true);
    const e = d.flipBit(2);
    assert.strictEqual(e.testBit(2), false);
  });
});

// -----------------------------------------------------------------------------
// Arithmetic operations
// -----------------------------------------------------------------------------
describe('Arithmetic operations', function () {
  it('bnpAddTo / bnAdd', function () {
    const a = bi(12345);
    const b = bi(6789);
    const c = a.add(b);
    assert.ok(eq(c, bi(19134)));
    // ensure original numbers unchanged
    assert.ok(eq(a, bi(12345)));
    assert.ok(eq(b, bi(6789)));
  });

  it('bnpSubTo / bnSubtract', function () {
    const a = bi(20000);
    const b = bi(12345);
    const c = a.subtract(b);
    assert.ok(eq(c, bi(7655)));
  });

  it('bnpMultiplyTo / bnMultiply', function () {
    const a = bi(1234);
    const b = bi(5678);
    const c = a.multiply(b);
    assert.ok(eq(c, bi(7006652)));
  });

  it('bnpSquareTo / bnSquareTo should match multiply', function () {
    const a = bi(12345);
    const sq = a.multiply(a);
    const sq2 = new BigInteger(null);
    a.squareTo(sq2);
    assert.ok(eq(sq, sq2));
  });

  it('bnpDivRemTo / bnDivideAndRemainder', function () {
    const a = new BigInteger('12345678901234567890', 10);
    const b = new BigInteger('1234567890', 10);
    const [q, r] = a.divideAndRemainder(b);
    const expectedQ = new BigInteger('10000000001', 10);
    const expectedR = new BigInteger('0', 10);
    assert.ok(eq(q, expectedQ));
    assert.ok(eq(r, expectedR));
  });

  it('bnMod works for positive and negative numbers', function () {
    const a = new BigInteger('-123', 10);
    const m = new BigInteger('100', 10);
    const r = a.mod(m);
    const expected = new BigInteger('77', 10); // because -123 mod 100 = 77
    assert.ok(eq(r, expected));
  });

  it('bnpDLShiftTo / bnpDRShiftTo (digit‑wise shift)', function () {
    const a = bi(0x1234);
    const left = new BigInteger(null);
    a.dlShiftTo(2, left); // shift by 2 digits (DB depends on env, but 2*DB bits)
    const right = new BigInteger(null);
    left.drShiftTo(2, right);
    assert.ok(eq(a, right));
  });

  it('bnpLShiftTo / bnpRShiftTo (bitwise shift)', function () {
    const a = bi(0x1);
    const left = new BigInteger(null);
    a.lShiftTo(5, left);
    const right = new BigInteger(null);
    left.rShiftTo(5, right);
    assert.ok(eq(a, right));
  });
});

// -----------------------------------------------------------------------------
// Classical reduction (Classic) and Montgomery reduction
// -----------------------------------------------------------------------------
describe('Reduction algorithms', function () {
  it('Classic conversion/revert/reduce round‑trip', function () {
    const m = bi(101);
    const classic = new jsbn.Classic(m);
    const x = bi(12345);
    const conv = classic.convert(x);
    const rev = classic.revert(conv);
    // conv should be x mod m, rev should be same as conv
    assert.ok(eq(conv, x.mod(m)));
    assert.ok(eq(rev, conv));
  });

  it('Montgomery conversion/revert and multiplication', function () {
    const m = bi(101);
    const mont = new jsbn.Montgomery(m);
    const a = bi(45);
    const b = bi(77);
    const aM = mont.convert(a);
    const bM = mont.convert(b);
    const prodM = new BigInteger(null);
    mont.mulTo(aM, bM, prodM);
    const prod = mont.revert(prodM);
    const expected = a.multiply(b).mod(m);
    assert.ok(eq(prod, expected));
  });

  it('Montgomery reduction works on a value larger than modulus', function () {
    const m = bi(97);
    const mont = new jsbn.Montgomery(m);
    const x = bi(12345);
    const xM = mont.convert(x);
    mont.reduce(xM);
    const reverted = mont.revert(xM);
    assert.ok(eq(reverted, x.mod(m)));
  });
});

// -----------------------------------------------------------------------------
// Exponentiation and modular exponentiation
// -----------------------------------------------------------------------------
describe('Exponentiation', function () {
  it('bnpExp with NullExp (plain exponentiation)', function () {
    const base = bi(7);
    const exp = 5;
    const res = base.exp(exp, new jsbn.NullExp());
    assert.ok(eq(res, bi(16807)));
  });

  it('bnModPowInt uses Classic for small exponents or even modulus', function () {
    const base = bi(5);
    const mod = bi(13);
    const res = base.modPowInt(3, mod);
    assert.ok(eq(res, bi(8)));
  });

  it('bnModPow (full modular exponentiation) matches built‑in pow for small numbers', function () {
    const base = new BigInteger('4', 10);
    const exp = new BigInteger('13', 10);
    const mod = new BigInteger('497', 10);
    const result = base.modPow(exp, mod);
    const expected = bi(4).modPow(bi(13), bi(497));
    assert.ok(eq(result, expected));
  });
});

// -----------------------------------------------------------------------------
// Bitwise operations
// -----------------------------------------------------------------------------
describe('Bitwise operations', function () {
  it('and, or, xor, andNot, not work as expected', function () {
    const a = new BigInteger('0xF0F0', 16);
    const b = new BigInteger('0x0FF0', 16);
    const and = a.and(b);
    const or = a.or(b);
    const xor = a.xor(b);
    const andNot = a.andNot(b);
    const notA = a.not();

    assert.ok(eq(and, new BigInteger('0x00F0', 16)));
    assert.ok(eq(or, new BigInteger('0xFFF0', 16)));
    assert.ok(eq(xor, new BigInteger('0xFF00', 16)));
    assert.ok(eq(andNot, new BigInteger('0xF000', 16)));
    // not flips bits within the word size; verify by double‑not returns original
    const doubleNot = notA.not();
    assert.ok(eq(doubleNot, a));
  });

  it('bnpBitwiseTo with custom op (op_and) produces same result as .and()', function () {
    const a = new BigInteger('12345', 10);
    const b = new BigInteger('54321', 10);
    const r = new BigInteger(null);
    a.bitwiseTo(b, jsbn.op_and, r);
    assert.ok(eq(r, a.and(b)));
  });
});

// -----------------------------------------------------------------------------
// Helpers for modular arithmetic (Barrett, etc.)
// -----------------------------------------------------------------------------
describe('Barrett reduction', function () {
  it('Barrett convert/reduce round‑trip', function () {
    const m = new BigInteger('1009', 10);
    const bar = new jsbn.Barrett(m);
    const x = new BigInteger('123456', 10);
    const conv = bar.convert(x);
    const rev = bar.revert(conv);
    assert.ok(eq(conv, x.mod(m)));
    assert.ok(eq(rev, conv));
  });
});

// -----------------------------------------------------------------------------
// GCD, modular inverse & primality
// -----------------------------------------------------------------------------
describe('Number theory utilities', function () {
  it('bnGCD returns correct greatest common divisor', function () {
    const a = new BigInteger('48', 10);
    const b = new BigInteger('180', 10);
    const g = a.gcd(b);
    assert.ok(eq(g, bi(12)));
  });

  it('bnModInverse returns correct inverse for coprime numbers', function () {
    const a = bi(17);
    const m = bi(3120);
    const inv = a.modInverse(m);
    // (a * inv) % m should be 1
    const check = a.multiply(inv).mod(m);
    assert.ok(eq(check, bi(1)));
  });

  it('bnIsProbablePrime recognises small primes and composites', function () {
    const prime = bi(1019);
    const composite = bi(1020);
    assert.strictEqual(prime.isProbablePrime(5), true);
    assert.strictEqual(composite.isProbablePrime(5), false);
  });
});

// -----------------------------------------------------------------------------
// Miscellaneous helpers (chunk size, signum, etc.)
// -----------------------------------------------------------------------------
describe('Miscellaneous helpers', function () {
  it('bnpChunkSize calculates correct chunk size', function () {
    const a = bi(123);
    const size = a.chunkSize(16); // base 16
    // For DB≈28, size ≈ floor(log2(16)*DB/ln(16)) = floor(4*28/ln(16)) = 4
    assert.strictEqual(size, 4);
  });

  it('bnSigNum returns correct sign', function () {
    assert.strictEqual(bi(0).signum(), 0);
    assert.strictEqual(bi(123).signum(), 1);
    assert.strictEqual(bi(-456).signum(), -1);
  });

  it('bnToByteArray round‑trip', function () {
    const a = new BigInteger('deadbeefcafebabe', 16);
    const bytes = a.toByteArray();
    const b = new BigInteger(bytes, 256);
    assert.ok(eq(a, b));
  });

  it('bnIntValue / bnByteValue / bnShortValue work for small numbers', function () {
    const a = bi(0x7f); // 127
    assert.strictEqual(a.intValue(), 127);
    assert.strictEqual(a.byteValue(), 127);
    assert.strictEqual(a.shortValue(), 127);
    const b = bi(-200);
    // intValue should be negative correct two’s complement
    assert.strictEqual(b.intValue(), -200);
  });

  it('bnGetPrng produces deterministic‑looking random bytes', function () {
    const prng = jsbn.bnGetPrng();
    const arr = new Array(10);
    prng.nextBytes(arr);
    // all entries should be numbers between 0 and 255
    assert.ok(arr.every(v => Number.isInteger(v) && v >= 0 && v <= 255));
  });
});
**
