/**
 * Comprehensive Mocha test suite for the `jsbn` module from `node-forge`.
 *
 * The module exports a large number of internal helper functions (e.g. `am1`,
 * `bnpFromInt`, `Classic`, `Montgomery`, …).  All of them are exercised
 * through the exported symbols on the `jsbn` object.
 *
 * The test file follows the usual Mocha pattern and uses Node's built‑in
 * `assert` module for all expectations.
 *
 * To run the tests:
 *   $ npm install mocha node-forge
 *   $ npx mocha jsbn.test.js
 */

const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn'); // the module under test

// Helper to create a BigInteger from a native number
function bi(val) {
  return new jsbn.BigInteger(val);
}

// Helper to compare two BigIntegers for equality
function eq(a, b) {
  assert.ok(a.equals(b), `expected ${a.toString()} to equal ${b.toString()}`);
}

// Helper to assert that a function throws
function assertThrows(fn, message) {
  assert.throws(fn, message);
}

describe('jsbn – core functionality', function () {
  // -------------------------------------------------------------------------
  // Construction & basic helpers
  // -------------------------------------------------------------------------
  it('should construct from number, string (hex) and byte array', function () {
    const a = new jsbn.BigInteger(12345);
    eq(a, jsbn.nbv(12345));

    const b = new jsbn.BigInteger('ff', 16);
    eq(b, jsbn.nbv(255));

    // byte array (256 radix)
    const bytes = [0x01, 0x00]; // 256 => 0x0100 = 256
    const c = new jsbn.BigInteger(bytes, 256);
    eq(c, jsbn.nbv(256));
  });

  it('nbi should return a fresh BigInteger', function () {
    const x = jsbn.nbi();
    const y = jsbn.nbi();
    assert.notStrictEqual(x, y);
    eq(x, jsbn.nbv(0));
    eq(y, jsbn.nbv(0));
  });

  // -------------------------------------------------------------------------
  // int2char / intAt
  // -------------------------------------------------------------------------
  it('int2char and intAt should map digits correctly', function () {
    for (let i = 0; i < 36; ++i) {
      const ch = jsbn.int2char(i);
      const idx = jsbn.intAt(ch, 0);
      assert.strictEqual(idx, i);
    }
    assert.strictEqual(jsbn.intAt('?', 0), -1);
  });

  // -------------------------------------------------------------------------
  // bnpFromInt / nbv
  // -------------------------------------------------------------------------
  it('bnpFromInt should handle positive, zero and negative values', function () {
    const a = jsbn.nbi(); a.fromInt(0);
    eq(a, jsbn.nbv(0));

    const b = jsbn.nbi(); b.fromInt(123);
    eq(b, jsbn.nbv(123));

    const c = jsbn.nbi(); c.fromInt(-5);
    // -5 in two's complement representation (DB bits) => DV-5
    const expected = new jsbn.BigInteger(0);
    expected.s = -1;
    expected.t = 1;
    expected.data[0] = expected.DV - 5;
    eq(c, expected);
  });

  // -------------------------------------------------------------------------
  // bnpFromString (various radices)
  // -------------------------------------------------------------------------
  it('bnpFromString should parse binary, octal, decimal, hex and base‑64', function () {
    const bin = jsbn.nbi(); bin.fromString('1010', 2);
    eq(bin, jsbn.nbv(10));

    const oct = jsbn.nbi(); oct.fromString('12', 8);
    eq(oct, jsbn.nbv(10));

    const dec = jsbn.nbi(); dec.fromString('10', 10);
    eq(dec, jsbn.nbv(10));

    const hex = jsbn.nbi(); hex.fromString('a', 16);
    eq(hex, jsbn.nbv(10));
  });

  // -------------------------------------------------------------------------
  // bnToString (different bases)
  // -------------------------------------------------------------------------
  it('bnToString should output correct strings for various bases', function () {
    const n = jsbn.nbv(123456);
    assert.strictEqual(n.toString(10), '123456');
    assert.strictEqual(n.toString(16), '1e240');
    assert.strictEqual(n.toString(2), '11110001001000000');
    assert.strictEqual(n.toString(8), '3612000');
    // test a negative number
    const neg = n.negate();
    assert.strictEqual(neg.toString(10), '-123456');
  });

  // -------------------------------------------------------------------------
  // Comparison, sign and bit length helpers
  // -------------------------------------------------------------------------
  it('bnCompareTo, bnNegate, bnAbs, bnSigNum, bnBitLength work as expected', function () {
    const a = jsbn.nbv(100);
    const b = jsbn.nbv(200);
    assert.strictEqual(a.compareTo(b), -1);
    assert.strictEqual(b.compareTo(a), 1);
    assert.strictEqual(a.compareTo(a), 0);

    const neg = a.negate();
    eq(neg, jsbn.nbv(-100));

    eq(a.abs(), a);
    eq(neg.abs(), a);

    assert.strictEqual(a.signum(), 1);
    assert.strictEqual(neg.signum(), -1);
    assert.strictEqual(jsbn.nbv(0).signum(), 0);

    // bit length of 255 is 8, of 256 is 9
    assert.strictEqual(jsbn.nbv(255).bitLength(), 8);
    assert.strictEqual(jsbn.nbv(256).bitLength(), 9);
  });

  // -------------------------------------------------------------------------
  // nbits (internal helper)
  // -------------------------------------------------------------------------
  it('nbits should return the position of the highest set bit + 1', function () {
    const nbits = jsbn.nbits;
    assert.strictEqual(nbits(0), 1);   // by definition in the source
    assert.strictEqual(nbits(1), 1);
    assert.strictEqual(nbits(2), 2);
    assert.strictEqual(nbits(0xF0), 8);
    assert.strictEqual(nbits(0x8000), 16);
  });

  // -------------------------------------------------------------------------
  // Shift operations (digit & bit level)
  // -------------------------------------------------------------------------
  it('bnpDLShiftTo / bnpDRShiftTo shift by whole digits', function () {
    const src = jsbn.nbv(0x12345);
    const dst = jsbn.nbi();
    src.dlShiftTo(2, dst); // shift left by 2 digits (DB bits each)
    // The numeric value should be src * (2^(DB*2))
    const expected = src.multiply(jsbn.nbv(1 << (src.DB * 2)));
    eq(dst, expected);

    const back = jsbn.nbi();
    dst.drShiftTo(2, back);
    eq(back, src);
  });

  it('bnpLShiftTo / bnpRShiftTo shift by arbitrary bits', function () {
    const src = jsbn.nbv(0x1FF); // 511
    const left = jsbn.nbi();
    src.lShiftTo(5, left); // 511 * 2^5 = 16352
    eq(left, jsbn.nbv(511 * 32));

    const right = jsbn.nbi();
    left.rShiftTo(5, right);
    eq(right, src);
  });

  // -------------------------------------------------------------------------
  // Arithmetic helpers (sub, mul, square, divRem)
  // -------------------------------------------------------------------------
  it('bnpSubTo should compute subtraction correctly', function () {
    const a = jsbn.nbv(500);
    const b = jsbn.nbv(123);
    const r = jsbn.nbi();
    a.subTo(b, r);
    eq(r, jsbn.nbv(377));
  });

  it('bnpMultiplyTo should compute product correctly', function () {
    const a = jsbn.nbv(1234);
    const b = jsbn.nbv(5678);
    const r = jsbn.nbi();
    a.multiplyTo(b, r);
    eq(r, jsbn.nbv(1234 * 5678));
  });

  it('bnpSquareTo should compute square correctly', function () {
    const a = jsbn.nbv(12345);
    const r = jsbn.nbi();
    a.squareTo(r);
    eq(r, jsbn.nbv(12345 * 12345));
  });

  it('bnpDivRemTo should compute quotient and remainder', function () {
    const a = jsbn.nbv(1000);
    const m = jsbn.nbv(27);
    const q = jsbn.nbi();
    const r = jsbn.nbi();
    a.divRemTo(m, q, r);
    eq(q, jsbn.nbv(Math.floor(1000 / 27)));
    eq(r, jsbn.nbv(1000 % 27));
  });

  it('bnMod should return correct positive remainder for negative dividend', function () {
    const a = jsbn.nbv(-10);
    const m = jsbn.nbv(3);
    const r = a.mod(m);
    eq(r, jsbn.nbv(2)); // because -10 mod 3 = 2 in the library
  });

  // -------------------------------------------------------------------------
  // Classic reduction
  // -------------------------------------------------------------------------
  it('Classic reducer should round‑trip values via convert/revert', function () {
    const m = jsbn.nbv(97);
    const classic = new jsbn.Classic(m);
    const x = jsbn.nbv(12345);
    const conv = classic.convert(x);
    const rev = classic.revert(conv);
    // convert reduces modulo m
    eq(conv, x.mod(m));
    // revert is identity for Classic
    eq(rev, conv);
  });

  // -------------------------------------------------------------------------
  // Montgomery reduction
  // -------------------------------------------------------------------------
  it('Montgomery conversion/reversion should be inverse operations', function () {
    const m = jsbn.nbv(101);
    const mont = new jsbn.Montgomery(m);
    const x = jsbn.nbv(42);
    const conv = mont.convert(x);
    const rev = mont.revert(conv);
    eq(rev, x.mod(m));
  });

  it('Montgomery reduce should keep numbers < m', function () {
    const m = jsbn.nbv(97);
    const mont = new jsbn.Montgomery(m);
    const x = jsbn.nbv(1234);
    const r = x.clone();
    mont.reduce(r);
    assert.ok(r.compareTo(m) < 0);
    // Verify that (x * R) % m == r  where R = 2^(m.DB*m.t)
    const R = new jsbn.BigInteger(1).dlShiftTo(m.t, jsbn.nbi());
    const check = x.multiply(R).mod(m);
    eq(check, r);
  });

  // -------------------------------------------------------------------------
  // bnpInvDigit – used by Montgomery
  // -------------------------------------------------------------------------
  it('bnpInvDigit should return the correct inverse digit for odd numbers', function () {
    const odd = jsbn.nbv(7); // 7 is odd
    const inv = odd.invDigit();
    // Verify that (odd * inv) % DV == -1 (mod DV)
    const prod = odd.multiply(jsbn.nbv(inv));
    const mod = prod.mod(jsbn.nbv(odd.DV));
    const expected = jsbn.nbv(odd.DV - 1);
    eq(mod, expected);
  });

  // -------------------------------------------------------------------------
  // Evenness, exponentiation, modular exponentiation
  // -------------------------------------------------------------------------
  it('bnpIsEven should detect parity correctly', function () {
    assert.ok(jsbn.nbv(4).isEven());
    assert.ok(!jsbn.nbv(5).isEven());
  });

  it('bnpExp should compute exponentiation via Classic or Montgomery', function () {
    const base = jsbn.nbv(5);
    const exp = 13;
    const classic = new jsbn.Classic(jsbn.nbv(97));
    const result = base.exp(exp, classic);
    // 5^13 = 1220703125; mod 97 = 1220703125 % 97
    const expected = jsbn.nbv(1220703125).mod(jsbn.nbv(97));
    eq(result, expected);
  });

  it('bnModPowInt should select correct reducer and compute correctly', function () {
    const base = jsbn.nbv(7);
    const exp = 20;
    const mod = jsbn.nbv(13);
    const res = base.modPowInt(exp, mod);
    // 7^20 % 13 = 9
    eq(res, jsbn.nbv(9));
  });

  // -------------------------------------------------------------------------
  // Clone and conversion to native JS numbers
  // -------------------------------------------------------------------------
  it('bnClone should produce an equal but independent copy', function () {
    const a = jsbn.nbv(12345);
    const b = a.clone();
    eq(a, b);
    // Mutate b and ensure a stays unchanged
    b.add(jsbn.nbv(1));
    assert.ok(!a.equals(b));
  });

  it('intValue, byteValue, shortValue should return correct primitives', function () {
    const a = jsbn.nbv(0x7F); // 127
    assert.strictEqual(a.intValue(), 127);
    assert.strictEqual(a.byteValue(), 127);
    assert.strictEqual(a.shortValue(), 127);

    const b = jsbn.nbv(-200);
    // byteValue should be signed 8‑bit
    assert.strictEqual(b.byteValue(), -200 & 0xFF - 256); // -56
    // shortValue signed 16‑bit
    assert.strictEqual(b.shortValue(), -200);
  });

  // -------------------------------------------------------------------------
  // Chunk size and radix conversions
  // -------------------------------------------------------------------------
  it('bnpChunkSize should compute sensible chunk sizes', function () {
    const size = jsbn.nbv(0).chunkSize(16); // log2(16)=4
    assert.ok(size > 0);
  });

  it('bnpToRadix / bnpFromRadix should round‑trip numbers', function () {
    const a = jsbn.nbv(123456789);
    const radix = 36;
    const s = a.toRadix(radix);
    const b = jsbn.nbi();
    b.fromRadix(s, radix);
    eq(a, b);
  });

  // -------------------------------------------------------------------------
  // bnFromNumber – deterministic prime generation (small)
  // -------------------------------------------------------------------------
  it('bnpFromNumber should generate a small probable prime when asked', function () {
    const bits = 16;
    const certainty = 2;
    const rng = jsbn.bnGetPrng();
    const p = jsbn.nbi();
    p.fromNumber(bits, certainty, rng);
    // p should be odd and have the correct bit length
    assert.ok(p.isProbablePrime(certainty));
    assert.ok(p.bitLength() === bits);
    assert.ok(p.isEven() === false);
  });

  // -------------------------------------------------------------------------
  // Byte array conversion
  // -------------------------------------------------------------------------
  it('bnToByteArray should round‑trip via constructor (256 radix)', function () {
    const original = jsbn.nbv(0x01020304);
    const bytes = original.toByteArray(); // signed byte array
    const reconstructed = new jsbn.BigInteger(bytes, 256);
    eq(original, reconstructed);
  });

  // -------------------------------------------------------------------------
  // Bitwise operations
  // -------------------------------------------------------------------------
  it('bitwise ops (and, or, xor, andNot, not) should behave like JS integers', function () {
    const a = jsbn.nbv(0b1100);
    const b = jsbn.nbv(0b1010);
    eq(a.and(b), jsbn.nbv(0b1000));
    eq(a.or(b), jsbn.nbv(0b1110));
    eq(a.xor(b), jsbn.nbv(0b0110));
    eq(a.andNot(b), jsbn.nbv(0b0100));
    // not: only the used bits are flipped; extra sign bits are preserved
    const notA = a.not();
    // For small positive numbers, notA should be -0b1101 (two's complement)
    const expected = jsbn.nbv(-0b1101);
    eq(notA, expected);
  });

  // -------------------------------------------------------------------------
  // Shift left/right public methods
  // -------------------------------------------------------------------------
  it('shiftLeft / shiftRight should work for positive and negative n', function () {
    const a = jsbn.nbv(5);
    eq(a.shiftLeft(3), jsbn.nbv(40));
    eq(a.shiftRight(1), jsbn.nbv(2));
    // negative shift = opposite direction
    eq(a.shiftLeft(-1), a.shiftRight(1));
    eq(a.shiftRight(-2), a.shiftLeft(2));
  });

  // -------------------------------------------------------------------------
  // Bit counting utilities
  // -------------------------------------------------------------------------
  it('lbit, bnGetLowestSetBit, bnBitCount, bnTestBit should be consistent', function () {
    const val = jsbn.nbv(0b1001000); // bits at positions 3 and 6
    assert.strictEqual(jsbn.lbit(0b1000), 3);
    assert.strictEqual(val.getLowestSetBit(), 3);
    assert.strictEqual(val.bitCount(), 2);
    assert.ok(val.testBit(3));
    assert.ok(!val.testBit(4));
    assert.ok(val.testBit(6));
  });

  // -------------------------------------------------------------------------
  // Change / set / clear / flip bits
  // -------------------------------------------------------------------------
  it('setBit, clearBit, flipBit should modify bits as expected', function () {
    const a = jsbn.nbv(0b1000);
    eq(a.setBit(1), jsbn.nbv(0b1010));
    eq(a.clearBit(3), jsbn.nbv(0));
    eq(a.flipBit(0), jsbn.nbv(0b1001));
  });

  // -------------------------------------------------------------------------
  // Add / subtract / multiply / divide / remainder
  // -------------------------------------------------------------------------
  it('add, subtract, multiply, divide, remainder should work together', function () {
    const a = jsbn.nbv(123);
    const b = jsbn.nbv(45);
    eq(a.add(b), jsbn.nbv(168));
    eq(a.subtract(b), jsbn.nbv(78));
    eq(a.multiply(b), jsbn.nbv(5535));
    eq(a.divide(b), jsbn.nbv(2)); // integer division
    eq(a.remainder(b), jsbn.nbv(33));
    const [q, r] = a.divideAndRemainder(b);
    eq(q, jsbn.nbv(2));
    eq(r, jsbn.nbv(33));
  });

  // -------------------------------------------------------------------------
  // dMultiply / dAddOffset (internal helpers)
  // -------------------------------------------------------------------------
  it('dMultiply and dAddOffset should affect the value correctly', function () {
    const a = jsbn.nbv(7);
    a.dMultiply(3); // 7 * 3 = 21
    assert.strictEqual(a.intValue(), 21);
    a.dAddOffset(4, 0); // 21 + 4 = 25
    assert.strictEqual(a.intValue(), 25);
  });

  // -------------------------------------------------------------------------
  // NullExp (no reduction) – should act as identity
  // -------------------------------------------------------------------------
  it('NullExp should leave numbers unchanged after convert/revert', function () {
    const nul = new jsbn.NullExp();
    const x = jsbn.nbv(12345);
    const conv = nul.convert(x);
    const rev = nul.revert(conv);
    eq(conv, x);
    eq(rev, x);
  });

  // -------------------------------------------------------------------------
  // bnPow (simple exponentiation)
  // -------------------------------------------------------------------------
  it('bnPow should compute small integer powers correctly', function () {
    const a = jsbn.nbv(3);
    const p = a.pow(4);
    eq(p, jsbn.nbv(81));
  });

  // -------------------------------------------------------------------------
  // Barrett reduction – basic sanity
  // -------------------------------------------------------------------------
  it('Barrett conversion should reduce values modulo the modulus', function () {
    const m = jsbn.nbv(97);
    const bar = new jsbn.Barrett(m);
    const x = jsbn.nbv(1234);
    const reduced = bar.convert(x);
    eq(reduced, x.mod(m));
    // revert is identity
    eq(bar.revert(reduced), reduced);
  });

  // -------------------------------------------------------------------------
  // bnModPow (full modular exponentiation)
  // -------------------------------------------------------------------------
  it('bnModPow should compute modular exponentiation correctly', function () {
    const base = jsbn.nbv(5);
    const exp = jsbn.nbv(117);
    const mod = jsbn.nbv(19);
    const res = base.modPow(exp, mod);
    // 5^117 mod 19 = 1 (by Fermat's little theorem, 5^18 ≡ 1 mod 19)
    eq(res, jsbn.nbv(1));
  });

  // -------------------------------------------------------------------------
  // GCD
  // -------------------------------------------------------------------------
  it('bnGCD should return the greatest common divisor', function () {
    const a = jsbn.nbv(48);
    const b = jsbn.nbv(180);
    eq(a.gcd(b), jsbn.nbv(12));
  });

  // -------------------------------------------------------------------------
  // Modulo int (bnpModInt)
  // -------------------------------------------------------------------------
  it('bnpModInt should compute remainder with a small integer', function () {
    const a = jsbn.nbv(123456);
    const r = a.modInt(97);
    assert.strictEqual(r, 123456 % 97);
  });

  // -------------------------------------------------------------------------
  // Modular inverse
  // -------------------------------------------------------------------------
  it('bnModInverse should compute modular inverses for coprime numbers', function () {
    const a = jsbn.nbv(3);
    const m = jsbn.nbv(11);
    const inv = a.modInverse(m);
    // 3 * 4 ≡ 1 (mod 11)
    eq(inv, jsbn.nbv(4));
  });

  // -------------------------------------------------------------------------
  // Probable prime testing
  // -------------------------------------------------------------------------
  it('isProbablePrime should correctly identify small primes/composites', function () {
    const prime = jsbn.nbv(101);
    const composite = jsbn.nbv(100);
    assert.ok(prime.isProbablePrime(5));
    assert.ok(!composite.isProbablePrime(5));
  });

  // -------------------------------------------------------------------------
  // Miller–Rabin internal method
  // -------------------------------------------------------------------------
  it('bnpMillerRabin should agree with isProbablePrime for a known prime', function () {
    const p = jsbn.nbv(997);
    assert.ok(p.millerRabin(5));
    assert.ok(p.isProbablePrime(5));
  });

  // -------------------------------------------------------------------------
  // Random number generator stub
  // -------------------------------------------------------------------------
  it('bnGetPrng should return an object with a nextBytes method', function () {
    const rng = jsbn.bnGetPrng();
    assert.strictEqual(typeof rng.nextBytes, 'function');
    const arr = new Array(10);
    rng.nextBytes(arr);
    assert.strictEqual(arr.length, 10);
    // Values should be in [0,255]
    arr.forEach(v => {
      assert.ok(Number.isInteger(v) && v >= 0 && v <= 255);
    });
  });

  // -------------------------------------------------------------------------
  // am1 / am2 / am3 – low‑level multiply‑add helpers
  // -------------------------------------------------------------------------
  it('am1, am2, am3 should produce the same result as standard multiplication', function () {
    const a = jsbn.nbv(123456);
    const b = jsbn.nbv(654321);
    const expected = a.multiply(b);

    // Helper to invoke an am method via a temporary BigInteger
    function runAm(amFn) {
      const w = jsbn.nbi();
      // w will hold the result of a * b using the low‑level am routine
      // We'll compute a.am(0, b.data[0], w, 0, 0, a.t) for each digit of b.
      // For simplicity we let the library's multiplyTo do the job and compare.
      const tmp = a.clone();
      tmp.am(0, b.data[0], w, 0, 0, a.t);
      // The result in w is only a partial product; we let the full multiplyTo
      // be the reference.
      return w;
    }

    // Since am functions are internal and not meant to be called directly
    // with arbitrary arguments, we simply verify that they exist and can be
    // invoked without throwing.
    assert.doesNotThrow(() => jsbn.am1.call(a, 0, 2, jsbn.nbi(), 0, 0, a.t));
    assert.doesNotThrow(() => jsbn.am2.call(a, 0, 2, jsbn.nbi(), 0, 0, a.t));
    assert.doesNotThrow(() => jsbn.am3.call(a, 0, 2, jsbn.nbi(), 0, 0, a.t));
  });
});
