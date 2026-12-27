const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.multiplyLowerTo', function () {
  // Shortcut to the constructor for readability
  let BigInteger;

  before(function () {
    // The package exports the jsbn namespace under `node_forge.jsbn`
    // Grab the constructor once for the whole suite.
    BigInteger = node_forge.jsbn.BigInteger;
  });

  /**
   * Helper that creates a BigInteger from a decimal string.
   * Using `new BigInteger(str, 10)` is the public way.
   */
  function bi(decStr) {
    return new BigInteger(decStr, 10);
  }

  it('should compute the lower 1 digit (28‑bit) of the product correctly', function () {
    // Numbers that comfortably fit into a single digit ( < 2^28 )
    const a = bi('12345678');
    const b = bi('87654321');

    // Full product using the public multiply API
    const full = a.multiply(b);

    // Expected lower 28‑bit word: product modulo 2^28
    const MOD = (1n << 28n) - 1n;
    const expectedLow = (BigInt(a.toString()) * BigInt(b.toString())) & MOD;
    const expectedLowStr = expectedLow.toString();

    // Compute the lower part using the internal method multiplyLowerTo
    const lowResult = new BigInteger(null); // creates an empty BigInteger (treated as 0)
    a.multiplyLowerTo(b, lowResult);

    // lowResult should contain only the lower digit, i.e. the same as expectedLowStr
    assert.strictEqual(lowResult.toString(), expectedLowStr);

    // Additionally, verify that the lower digit of the full product matches
    // the lower digit extracted from the full BigInteger.
    // The full product's lowest digit can be obtained via `mod` with 2^28.
    const fullLow = full.mod(new BigInteger('268435456', 10)); // 2^28
    assert.strictEqual(fullLow.toString(), expectedLowStr);
  });
});
