const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.isProbablePrime', function () {
  // Shortcut to the constructor for readability
  let BigInteger;

  // Helper to create a BigInteger from a JavaScript number safely.
  // Passing a string avoids the internal path that expects a random
  // number generator (rng) when the argument is a raw number.
  function bigIntFromNumber(num) {
    return new BigInteger(num.toString(10));
  }

  before(function () {
    // The jsbn implementation is exposed via node_forge.jsbn
    BigInteger = node_forge.jsbn.BigInteger;
    // Sanity check that the constructor exists
    assert.ok(typeof BigInteger === 'function', 'BigInteger constructor should be available');
  });

  it('should identify small primes correctly', function () {
    const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
    primes.forEach(p => {
      const bi = bigIntFromNumber(p);
      // Use a modest certainty (t = 5) – more than enough for tiny numbers
      assert.strictEqual(bi.isProbablePrime(5), true, `${p} should be prime`);
    });
  });

  it('should reject 0 and 1 as non‑prime', function () {
    const zero = bigIntFromNumber(0);
    const one = bigIntFromNumber(1);
    assert.strictEqual(zero.isProbablePrime(5), false, '0 is not prime');
    assert.strictEqual(one.isProbablePrime(5), false, '1 is not prime');
  });

  it('should reject even numbers greater than 2', function () {
    const evens = [4, 6, 8, 10, 12, 100, 1024];
    evens.forEach(n => {
      const bi = bigIntFromNumber(n);
      assert.strictEqual(bi.isProbablePrime(5), false, `${n} is even and should not be prime`);
    });
  });

  it('should correctly identify known composites', function () {
    const composites = [9, 15, 21, 25, 35, 49, 77, 91, 100, 121];
    composites.forEach(c => {
      const bi = bigIntFromNumber(c);
      assert.strictEqual(bi.isProbablePrime(5), false, `${c} should be composite`);
    });
  });

  it('should correctly identify larger known primes', function () {
    // 32416190071 is a known prime (≈ 3·10^10)
    const largePrime = new BigInteger('32416190071');
    assert.strictEqual(largePrime.isProbablePrime(10), true, '32416190071 should be prime');
  });

  it('should return a boolean value', function () {
    const bi = bigIntFromNumber(17);
    const result = bi.isProbablePrime(5);
    assert.strictEqual(typeof result, 'boolean', 'Result should be a boolean');
  });

  it('should throw TypeError when called on a plain number', function () {
    // `this` is a primitive number, so `this.abs` is undefined.
    assert.throws(
      () => {
        // Explicitly bind `this` to a number.
        BigInteger.prototype.isProbablePrime.call(5, 5);
      },
      TypeError,
      'Calling isProbablePrime on a non‑BigInteger should throw TypeError'
    );
  });

  it('should throw TypeError when called with null as `this`', function () {
    assert.throws(
      () => {
        // Explicitly bind `this` to null.
        BigInteger.prototype.isProbablePrime.call(null, 7);
      },
      TypeError,
      'Calling isProbablePrime with null `this` should throw TypeError'
    );
  });
});
