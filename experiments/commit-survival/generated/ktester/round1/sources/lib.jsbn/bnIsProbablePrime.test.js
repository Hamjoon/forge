const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.isProbablePrime', function () {
  /** @type {Function} */
  let BigInteger;
  /** Helper to create a BigInteger from a number or string */
  const bi = (value) => new BigInteger(value.toString(), 10);

  // Grab the constructor from the exported jsbn namespace once for the suite.
  before(function () {
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // No per‑test state is required at the moment, but the hooks are kept for
  // future expansion and to satisfy the requested structure.
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should return true for small known primes', function () {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
    primes.forEach(p => {
      const bi = new BigInteger(p.toString(), 10);
      // 5 Miller‑Rabin rounds give a negligible error probability for these sizes.
      assert.strictEqual(bi.isProbablePrime(5), true, `${p} should be reported as prime`);
    });
  });

  it('should return false for small known composites', function () {
    const composites = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20];
    composites.forEach(c => {
      const bi = new BigInteger(c.toString(), 10);
      assert.strictEqual(bi.isProbablePrime(5), false, `${c} should be reported as composite`);
    });
  });

  it('should correctly identify a large probable prime', function () {
    // 2^127 - 1 is a known 127‑bit Mersenne prime.
    const dec = '170141183460469231731687303715884105727';
    const bi = new BigInteger(dec, 10);
    // With 10 Miller‑Rabin rounds the false‑positive probability is astronomically low.
    assert.strictEqual(bi.isProbablePrime(10), true);
  });

  it('should reject a large composite number', function () {
    // Take the previous prime and add 1 → an even composite.
    const dec = '170141183460469231731687303715884105727';
    const prime = new BigInteger(dec, 10);
    const composite = prime.add(BigInteger.ONE); // even number, definitely composite
    assert.strictEqual(composite.isProbablePrime(5), false);
  });

  it('should return true for a low‑prime (7)', function () {
    const bi7 = bi(7);
    assert.strictEqual(bi7.isProbablePrime(5), true);
  });

  it('should return false for a low‑prime range composite (9)', function () {
    const bi9 = bi(9);
    assert.strictEqual(bi9.isProbablePrime(3), false);
  });

  it('should reject an even number above the low‑prime table (1024)', function () {
    const bi1024 = bi(1024);
    assert.strictEqual(bi1024.isProbablePrime(4), false);
  });

  it('should detect a composite with a small‑prime divisor (13117 = 13×1013)', function () {
    const bi13117 = bi(13117);
    assert.strictEqual(bi13117.isProbablePrime(6), false);
  });

  it('should correctly identify a large probable prime (104729)', function () {
    const prime = bi(104729);
    assert.strictEqual(prime.isProbablePrime(8), true);
  });

  it('should reject a large composite (104729 × 104723)', function () {
    const p1 = bi(104729);
    const p2 = bi(104723);
    const composite = p1.multiply(p2);
    assert.strictEqual(composite.isProbablePrime(5), false);
  });

  it('should return true when certainty t = 0 (prime 109)', function () {
    const bi109 = bi(109);
    assert.strictEqual(bi109.isProbablePrime(0), true);
  });

  it('should treat a negative low‑prime as prime (-7)', function () {
    const biNeg7 = bi('-7');
    assert.strictEqual(biNeg7.isProbablePrime(5), true);
  });

  it('should treat a negative low‑prime range composite as composite (-9)', function () {
    const biNeg9 = bi('-9');
    assert.strictEqual(biNeg9.isProbablePrime(5), false);
  });

  it('should return false for zero', function () {
    const zero = bi(0);
    assert.strictEqual(zero.isProbablePrime(5), false);
  });

  it('should return false for one', function () {
    const one = bi(1);
    assert.strictEqual(one.isProbablePrime(5), false);
  });

  it('should return true for the smallest low‑prime (2)', function () {
    const two = bi(2);
    assert.strictEqual(two.isProbablePrime(5), true);
  });

  it('should return true for the maximum low‑prime (509)', function () {
    const maxLow = bi(509);
    assert.strictEqual(maxLow.isProbablePrime(5), true);
  });

  it('should reject 511 (7×73) which lies just above the low‑prime table', function () {
    const bi511 = bi(511);
    assert.strictEqual(bi511.isProbablePrime(5), false);
  });

  it('should accept 521 (prime just above max low‑prime)', function () {
    const bi521 = bi(521);
    assert.strictEqual(bi521.isProbablePrime(5), true);
  });

  it('should reject 4199 (13×17×19) via the multi‑prime loop', function () {
    const bi4199 = bi(4199);
    assert.strictEqual(bi4199.isProbablePrime(5), false);
  });

  it('should return true for a large prime when t is negative (-3)', function () {
    const prime = bi(104729);
    assert.strictEqual(prime.isProbablePrime(-3), true);
  });

  it('should throw TypeError when called on a plain number', function () {
    assert.throws(() => {
      // eslint-disable-next-line no-prototype-builtins
      BigInteger.prototype.isProbablePrime.call(7, 5);
    }, TypeError);
  });

  it('should throw TypeError when this is null', function () {
    assert.throws(() => {
      BigInteger.prototype.isProbablePrime.call(null, 3);
    }, TypeError);
  });

  it('should throw TypeError when this is undefined', function () {
    assert.throws(() => {
      BigInteger.prototype.isProbablePrime.call(undefined, 1);
    }, TypeError);
  });
});
