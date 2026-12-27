const assert = require('assert');
const node_forge = require('node-forge');

const { BigInteger } = node_forge.jsbn;

// Helper to create a BigInteger from a decimal string.
function bigIntFromDec(decStr) {
  // The BigInteger constructor can take a string and a radix.
  return new BigInteger(decStr, 10);
}

// Helper to create a BigInteger from a value (string or number).
function bigIntFrom(value) {
  // The constructor accepts (value, radix). For numbers the radix is ignored.
  if (typeof value === 'string') {
    return new BigInteger(value, 10);
  }
  return new BigInteger(value, 10);
}

// RNG wrapper matching the signature expected by `isProbablePrime`.
// It returns a **BigInteger** generated from the requested number of random bytes.
function rng(numBytes) {
  // Forge's random returns a binary string; convert it to hex and then to a BigInteger.
  const bytes = node_forge.random.getBytesSync(numBytes);
  const hex = Buffer.from(bytes, 'binary').toString('hex');
  return new BigInteger(hex, 16);
}

describe('jsbn.BigInteger.prototype.isProbablePrime (Miller‑Rabin)', function () {
  // The number of Miller‑Rabin rounds to use in the tests.
  const rounds = 5;

  it('should exist on the prototype', function () {
    const bi = bigIntFromDec('3');
    assert.strictEqual(typeof bi.isProbablePrime, 'function');
  });

  it('should correctly identify small prime numbers', function () {
    const smallPrimes = ['2', '3', '5', '7', '11', '13', '17', '19', '23', '29', '31'];
    smallPrimes.forEach((p) => {
      const bi = bigIntFromDec(p);
      // Pass the RNG as the second argument as required by the implementation.
      assert.strictEqual(bi.isProbablePrime(rounds, rng), true, `${p} should be prime`);
    });
  });

  it('should correctly identify small composite numbers', function () {
    const smallComposites = ['4', '6', '8', '9', '10', '12', '14', '15', '16', '18', '20'];
    smallComposites.forEach((c) => {
      const bi = bigIntFromDec(c);
      assert.strictEqual(bi.isProbablePrime(rounds, rng), false, `${c} should be composite`);
    });
  });

  it('should correctly identify a larger known prime', function () {
    // 104729 is the 10000th prime.
    const bi = bigIntFromDec('104729');
    assert.strictEqual(bi.isProbablePrime(rounds, rng), true);
  });

  it('should correctly identify a larger known composite', function () {
    // 104730 = 2 * 3 * 5 * 3491 (definitely composite)
    const bi = bigIntFromDec('104730');
    assert.strictEqual(bi.isProbablePrime(rounds, rng), false);
  });

  it('should return false for 0 and 1 (non‑prime)', function () {
    const zero = bigIntFromDec('0');
    const one = bigIntFromDec('1');
    assert.strictEqual(zero.isProbablePrime(rounds, rng), false);
    assert.strictEqual(one.isProbablePrime(rounds, rng), false);
  });
});
