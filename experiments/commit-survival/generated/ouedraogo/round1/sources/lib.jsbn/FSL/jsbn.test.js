const assert = require('assert');
const jsbn = require('node-forge/lib/jsbn');

describe('jsbn core functionality', function () {
  // helpers
  const BI = jsbn.BigInteger;
  const zero = BI.ZERO;
  const one = BI.ONE;

  it('int2char / intAt should map characters correctly', function () {
    assert.strictEqual(jsbn.int2char(10), 'a');
    assert.strictEqual(jsbn.int2char(35), 'z');
    assert.strictEqual(jsbn.intAt('a', 0), 10);
    assert.strictEqual(jsbn.intAt('Z', 0), 35);
    assert.strictEqual(jsbn.intAt('9', 0), 9);
    assert.strictEqual(jsbn.intAt('?', 0), -1);
  });

  it('nbv should create a BigInteger with the given value', function () {
    const bi = jsbn.nbv(12345);
    assert.strictEqual(bi.compareTo(new BI('12345')), 0);
  });

  it('bnpFromInt should set the correct internal representation', function () {
    const bi = new BI();
    bi.fromInt(0);
    assert.strictEqual(bi.compareTo(zero), 0);
    bi.fromInt(42);
    assert.strictEqual(bi.compareTo(new BI('42')), 0);
    bi.fromInt(-7);
    assert.strictEqual(bi.compareTo(new BI('-7')), 0);
  });

  it('bnpFromString should parse different radices', function () {
    const bi = new BI();
    bi.fromString('ff', 16);
    assert.strictEqual(bi.toString(16), 'ff');
    bi.fromString('777', 8);
    assert.strictEqual(bi.toString(8), '777');
    bi.fromString('1011', 2);
    assert.strictEqual(bi.toString(2), '1011');
  });

  it('bnToString should output correct strings for common radices', function () {
    const bi = new BI('123456789');
    assert.strictEqual(bi.toString(10), '123456789');
    assert.strictEqual(bi.toString(16), '75bcd15');
    assert.strictEqual(bi.toString(2).length, bi.bitLength());
  });

  it('bnNegate and bnAbs should work', function () {
    const bi = new BI('-123');
    const neg = bi.negate();
    assert.strictEqual(neg.compareTo(new BI('123')), 0);
    assert.strictEqual(bi.abs().compareTo(new BI('123')), 0);
    assert.strictEqual(zero.negate().compareTo(zero), 0);
  });

  it('bnCompareTo should order numbers correctly', function () {
    const a = new BI('100');
    const b = new BI('200');
    assert.strictEqual(a.compareTo(b) < 0, true);
    assert.strictEqual(b.compareTo(a) > 0, true);
    assert.strictEqual(a.compareTo(a), 0);
  });

  it('nbits should count bits correctly', function () {
    assert.strictEqual(jsbn.nbits(0), 1);
    assert.strictEqual(jsbn.nbits(1), 1);
    assert.strictEqual(jsbn.nbits(2), 2);
    assert.strictEqual(jsbn.nbits(0xFFFFFFFF), 32);
  });

  it('bnBitLength should reflect the true bit length', function () {
    const bi = new BI('0');
    assert.strictEqual(bi.bitLength(), 0);
    const bi2 = new BI('1024');
    assert.strictEqual(bi2.bitLength(), 11);
  });

  it('shift left/right (DL/DR) should move digit blocks', function () {
    const a = new BI('12345');
    const b = jsbn.nbi();
    a.dlShiftTo(2, b);
    const c = jsbn.nbi();
    b.drShiftTo(2, c);
    assert.strictEqual(c.compareTo(a), 0);
  });

  it('bnpLShiftTo / bnpRShiftTo should shift bits correctly', function () {
    const a = new BI('12345');
    const left = jsbn.nbi();
    a.lShiftTo(5, left);
    const right = jsbn.nbi();
    left.rShiftTo(5, right);
    assert.strictEqual(right.compareTo(a), 0);
  });

  it('bnpSubTo should compute subtraction', function () {
    const a = new BI('500');
    const b = new BI('123');
    const r = jsbn.nbi();
    a.subTo(b, r);
    assert.strictEqual(r.toString(), '377');
  });

  it('bnpMultiplyTo should compute multiplication', function () {
    const a = new BI('123');
    const b = new BI('456');
    const r = jsbn.nbi();
    a.multiplyTo(b, r);
    assert.strictEqual(r.toString(), (123 * 456).toString());
  });

  it('bnpSquareTo should compute square', function () {
    const a = new BI('789');
    const r = jsbn.nbi();
    a.squareTo(r);
    assert.strictEqual(r.toString(), (789 * 789).toString());
  });

  it('bnpDivRemTo should compute quotient and remainder', function () {
    const a = new BI('1000');
    const m = new BI('33');
    const q = jsbn.nbi();
    const r = jsbn.nbi();
    a.divRemTo(m, q, r);
    assert.strictEqual(q.toString(), Math.floor(1000 / 33).toString());
    assert.strictEqual(r.toString(), (1000 % 33).toString());
  });

  it('bnMod should return proper modulus (positive result)', function () {
    const a = new BI('-10');
    const m = new BI('7');
    const r = a.mod(m);
    assert.strictEqual(r.toString(), '4'); // because -10 mod 7 = 4
  });

  it('Classic reduction should convert/revert correctly', function () {
    const m = new BI('97');
    const classic = new jsbn.Classic(m);
    const x = new BI('123');
    const conv = classic.convert(x);
    const rev = classic.revert(conv);
    assert.strictEqual(rev.compareTo(x.mod(m)), 0);
  });

  it('Montgomery reduction should work for a small modulus', function () {
    const m = new BI('101');
    const mont = new jsbn.Montgomery(m);
    const x = new BI('1234');
    const conv = mont.convert(x);
    const rev = mont.revert(conv);
    assert.strictEqual(rev.compareTo(x.mod(m)), 0);
  });

  it('bnpInvDigit should compute inverse digit for odd numbers', function () {
    const odd = new BI('7');
    const inv = odd.invDigit();
    // Verify that (odd * inv) ≡ -1 (mod 2^dbits)
    const product = odd.multiply(new BI(inv));
    const mask = (1 << jsbn.BigInteger.prototype.DB) - 1;
    assert.strictEqual((product.data[0] & mask), mask);
  });

  it('bnpIsEven should detect even numbers', function () {
    const even = new BI('24');
    const odd = new BI('25');
    assert.strictEqual(even.isEven(), true);
    assert.strictEqual(odd.isEven(), false);
  });

  it('bnpExp with Classic should compute modular exponentiation', function () {
    const base = new BI('5');
    const exp = 3;
    const mod = new BI('13');
    const classic = new jsbn.Classic(mod);
    const result = base.exp(exp, classic);
    assert.strictEqual(result.toString(), '8'); // 5^3 = 125 mod 13 = 8
  });

  it('bnModPowInt should select correct reduction and compute', function () {
    const base = new BI('4');
    const exp = 5;
    const mod = new BI('7');
    const result = base.modPowInt(exp, mod);
    assert.strictEqual(result.toString(), (Math.pow(4,5) % 7).toString());
  });

  it('clone should produce an equal but distinct object', function () {
    const a = new BI('999');
    const b = a.clone();
    assert.strictEqual(a.compareTo(b), 0);
    b.addTo(one, b); // mutate b
    assert.notStrictEqual(a.compareTo(b), 0);
  });

  it('intValue / byteValue / shortValue should return correct numbers', function () {
    const a = new BI('257');
    assert.strictEqual(a.intValue(), 257);
    assert.strictEqual(a.byteValue(), 1); // 257 = 0x0101 -> low byte 1
    assert.strictEqual(a.shortValue(), 257);
  });

  it('bnpChunkSize should compute reasonable chunk size', function () {
    const bi = new BI('123456');
    const size = bi.chunkSize(10);
    assert.ok(size > 0);
  });

  it('bnSigNum should return sign correctly', function () {
    assert.strictEqual(zero.signum(), 0);
    assert.strictEqual(one.signum(), 1);
    assert.strictEqual(new BI('-5').signum(), -1);
  });

  it('toRadix / fromRadix should round‑trip', function () {
    const a = new BI('123456789');
    const s = a.toRadix(36);
    const b = new BI();
    b.fromRadix(s, 36);
    assert.strictEqual(a.compareTo(b), 0);
  });

  it('bnFromNumber with deterministic RNG should produce reproducible value', function () {
    const rng = { nextBytes: (arr) => { for (let i = 0; i < arr.length; ++i) arr[i] = 0; } };
    const bi = new BI(64, rng); // 64‑bit number, all bytes zero => value 0
    assert.strictEqual(bi.compareTo(zero), 0);
  });

  it('bnToByteArray should produce correct two‑s complement array', function () {
    const a = new BI('258');
    const arr = a.toByteArray(); // should be [0,1,2] (sign 0, then 0x01,0x02)
    assert.deepStrictEqual(arr, [0, 1, 2]);
    const neg = new BI('-258');
    const negArr = neg.toByteArray();
    // -258 = 0xFE,0xFE (two’s complement); first byte is sign -1 (0xFF)
    assert.strictEqual(negArr[0], -1);
  });

  it('bitwise operations should behave as expected', function () {
    const a = new BI('0b1100'); // 12
    const b = new BI('0b1010'); // 10
    assert.strictEqual(a.and(b).toString(2), '1000');
    assert.strictEqual(a.or(b).toString(2), '1110');
    assert.strictEqual(a.xor(b).toString(2), '0110');
    assert.strictEqual(a.andNot(b).toString(2), '0100');
    assert.strictEqual(a.not().toString(2).slice(-4), '0011'); // complement of 1100
  });

  it('shiftLeft / shiftRight should move bits correctly', function () {
    const a = new BI('15'); // 1111
    const left = a.shiftLeft(3);
    assert.strictEqual(left.toString(2), '1111000');
    const right = left.shiftRight(3);
    assert.strictEqual(right.compareTo(a), 0);
  });

  it('lowest set bit utilities should work', function () {
    const a = new BI('0b1001000'); // 72
    assert.strictEqual(a.getLowestSetBit(), 3);
    assert.strictEqual(a.lbit(0b1000), 3);
  });

  it('bitCount should count set bits', function () {
    const a = new BI('0b1110101'); // 117
    assert.strictEqual(a.bitCount(), 5);
  });

  it('testBit / setBit / clearBit / flipBit should manipulate bits', function () {
    const a = new BI('0');
    const b = a.setBit(5);
    assert.strictEqual(b.testBit(5), true);
    const c = b.clearBit(5);
    assert.strictEqual(c.testBit(5), false);
    const d = c.flipBit(2);
    assert.strictEqual(d.testBit(2), true);
  });

  it('add/subtract/multiply/divide/remainder should be consistent', function () {
    const a = new BI('12345');
    const b = new BI('67');
    const sum = a.add(b);
    const diff = sum.subtract(b);
    const prod = a.multiply(b);
    const quot = prod.divide(a);
    const rem = prod.remainder(a);
    assert.strictEqual(diff.compareTo(a), 0);
    assert.strictEqual(quot.compareTo(b), 0);
    assert.strictEqual(rem.compareTo(zero), 0);
  });

  it('divideAndRemainder should return quotient and remainder array', function () {
    const a = new BI('100');
    const b = new BI('7');
    const [q, r] = a.divideAndRemainder(b);
    assert.strictEqual(q.toString(), '14');
    assert.strictEqual(r.toString(), '2');
  });

  it('dMultiply and dAddOffset should affect the number correctly', function () {
    const a = new BI('3');
    a.dMultiply(4); // *4
    assert.strictEqual(a.toString(), '12');
    a.dAddOffset(5, 0);
    assert.strictEqual(a.toString(), '17');
  });

  it('NullExp should behave as identity reducer', function () {
    const nullExp = new jsbn.NullExp();
    const x = new BI('9');
    const y = new BI('3');
    const r = jsbn.nbi();
    nullExp.mulTo(x, y, r);
    assert.strictEqual(r.compareTo(x.multiply(y)), 0);
  });

  it('pow should compute exponentiation via exp with NullExp', function () {
    const a = new BI('2');
    const r = a.pow(10);
    assert.strictEqual(r.toString(), (2 ** 10).toString());
  });

  it('Barrett reduction should reduce correctly', function () {
    const m = new BI('97');
    const bar = new jsbn.Barrett(m);
    const x = new BI('12345');
    const conv = bar.convert(x);
    const rev = bar.revert(conv);
    assert.strictEqual(rev.compareTo(x.mod(m)), 0);
  });

  it('modPow (big exponent) should give same result as built‑in pow %', function () {
    const base = new BI('7');
    const exp = new BI('123');
    const mod = new BI('13');
    const result = base.modPow(exp, mod);
    // verify with simple repeated multiplication (small numbers)
    let expected = one;
    for (let i = 0; i < 123; ++i) {
      expected = expected.multiply(base).mod(mod);
    }
    assert.strictEqual(result.compareTo(expected), 0);
  });

  it('gcd should compute greatest common divisor', function () {
    const a = new BI('48');
    const b = new BI('180');
    const g = a.gcd(b);
    assert.strictEqual(g.toString(), '12');
  });

  it('modInt should compute remainder for small modulus', function () {
    const a = new BI('123456');
    assert.strictEqual(a.modInt(1000), 456);
  });

  it('modInverse should compute modular inverse', function () {
    const a = new BI('3');
    const m = new BI('11');
    const inv = a.modInverse(m);
    assert.strictEqual(inv.toString(), '4'); // 3*4 ≡ 1 (mod 11)
  });

  it('isProbablePrime should correctly identify small primes/composites', function () {
    const prime = new BI('101');
    const comp = new BI('102');
    assert.strictEqual(prime.isProbablePrime(5), true);
    assert.strictEqual(comp.isProbablePrime(5), false);
  });

  it('millerRabin (internal) should agree with isProbablePrime for a prime', function () {
    const p = new BI('103');
    assert.strictEqual(p.millerRabin(5), true);
  });

  it('bnGetPrng should return an object with nextBytes method', function () {
    const prng = jsbn.bnGetPrng();
    assert.strictEqual(typeof prng.nextBytes, 'function');
    const arr = new Array(5);
    prng.nextBytes(arr);
    assert.strictEqual(arr.length, 5);
  });
});
