const assert = require('assert');
const node_forge = require('node-forge');

// Helper to create a BigInteger from a number/string/BigInt
function bi(value) {
  // Ensure we always pass a decimal string to the constructor
  return new node_forge.jsbn.BigInteger(value.toString(), 10);
}

// Compute the expected upper part of the product using native BigInt.
// The internal representation of jsbn uses 26‑bit words, therefore discarding
// `n` lower words corresponds to a right‑shift of `26 * n` bits.
function expectedUpper(aBI, bBI, n) {
  const a = BigInt(aBI.toString()); // decimal string → BigInt
  const b = BigInt(bBI.toString());
  const product = a * b;
  const shift = 26n * BigInt(n);
  const upper = product >> shift; // discard n lower words
  return bi(upper);
}

describe('jsbn.BigInteger.prototype.multiplyUpperTo', function () {
  // Shared variables for the suite
  let a, b, result, n;

  // Runs before each test in this block
  beforeEach(function () {
    // Fresh instances for every test
    a = null;
    b = null;
    result = new node_forge.jsbn.BigInteger(null);
    n = null;
  });

  // -----------------------------------------------------------------
  // Test cases
  // -----------------------------------------------------------------
  it('should return the full product when n = 0 (no words discarded)', function () {
    a = bi('12345678901234567890');
    b = bi('98765432109876543210');
    n = 0;

    a.multiplyUpperTo(b, n, result);

    const expected = expectedUpper(a, b, n);
    assert.strictEqual(
      result.compareTo(expected),
      0,
      `Expected ${expected.toString()} but got ${result.toString()}`
    );
  });

  it('should correctly compute the upper part when discarding 1 word (26 bits)', function () {
    a = bi('12345678901234567890');
    b = bi('98765432109876543210');
    n = 1; // discard the lowest 26 bits

    a.multiplyUpperTo(b, n, result);

    const expected = expectedUpper(a, b, n);
    assert.strictEqual(
      result.compareTo(expected),
      0,
      `Expected ${expected.toString()} but got ${result.toString()}`
    );
  });

  it('should correctly compute the upper part when discarding multiple words', function () {
    a = bi('1122334455667788990011223344556677');
    b = bi('9988776655443322110099887766554433');
    n = 3; // discard the lowest 3 * 26 = 78 bits

    a.multiplyUpperTo(b, n, result);

    const expected = expectedUpper(a, b, n);
    assert.strictEqual(
      result.compareTo(expected),
      0,
      `Expected ${expected.toString()} but got ${result.toString()}`
    );
  });

  it('should handle small numbers and larger n gracefully', function () {
    a = bi('12345');
    b = bi('67890');
    n = 2; // discarding more bits than the product actually has should give 0

    a.multiplyUpperTo(b, n, result);

    const expected = expectedUpper(a, b, n);
    assert.strictEqual(
      result.compareTo(expected),
      0,
      `Expected ${expected.toString()} but got ${result.toString()}`
    );
  });
});
