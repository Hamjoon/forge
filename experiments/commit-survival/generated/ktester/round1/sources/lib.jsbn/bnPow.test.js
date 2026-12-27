const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.pow', function () {
  // Shared instances used by multiple tests
  let two, five, negativeOne;
  // Additional instances required by later tests
  let negTwo, zero, one, big45, big456789;

  before(function () {
    // Runs once before all tests
    // Create some reusable BigInteger objects
    two = new node_forge.jsbn.BigInteger('2');
    five = new node_forge.jsbn.BigInteger('5');
    negativeOne = new node_forge.jsbn.BigInteger('-1');

    // Additional shared objects
    negTwo = new node_forge.jsbn.BigInteger('-2');
    zero = new node_forge.jsbn.BigInteger('0');
    one = new node_forge.jsbn.BigInteger('1');
    big45 = new node_forge.jsbn.BigInteger('12345');
    big456789 = new node_forge.jsbn.BigInteger('123456789');
  });

  after(function () {
    // Cleanup references (helps GC in long test runs)
    two = five = negativeOne = null;
    negTwo = zero = one = big45 = big456789 = null;
  });

  it('should return ONE for exponent 0 (any base)', function () {
    const result = two.pow(0);
    assert.ok(result.equals(node_forge.jsbn.BigInteger.ONE));
  });

  it('should return ONE for negative exponent (treated as invalid)', function () {
    const result = five.pow(-3);
    assert.ok(result.equals(node_forge.jsbn.BigInteger.ONE));
  });

  it('should correctly compute small powers (2^3 = 8)', function () {
    const result = two.pow(3);
    const expected = new node_forge.jsbn.BigInteger('8');
    assert.ok(result.equals(expected));
  });

  it('should correctly compute larger powers (5^4 = 625)', function () {
    const result = five.pow(4);
    const expected = new node_forge.jsbn.BigInteger('625');
    assert.ok(result.equals(expected));
  });

  it('should not mutate the original BigInteger instance', function () {
    const original = new node_forge.jsbn.BigInteger('7');
    const copy = original.clone(); // keep a snapshot
    const _ = original.pow(5); // compute power, ignore result
    assert.ok(original.equals(copy), 'original instance was mutated');
  });

  it('should handle exponent 1 (returns the same value)', function () {
    const result = negativeOne.pow(1);
    const expected = new node_forge.jsbn.BigInteger('-1');
    assert.ok(result.equals(expected));
  });

  it('bnPow – basic exponent handling for base 2', function () {
    const cases = [
      { e: 0, expected: '1', description: 'Exponent is zero (e < 1)' },
      { e: -3, expected: '1', description: 'Exponent is negative (e < 1)' },
      { e: 1, expected: '2', description: 'Exponent is one' },
      { e: 2, expected: '4', description: 'Exponent 2 (binary 10)' },
      { e: 5, expected: '32', description: 'Exponent 5 (binary 101)' },
      { e: 4294967297, expected: '1', description: 'Exponent exceeds 0xffffffff' }
    ];

    cases.forEach(({ e, expected, description }) => {
      const result = two.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=2, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('bnPow – additional small exponents for base 2', function () {
    const cases = [
      { e: 3, expected: '8', description: 'Exponent 3 (binary 11)' },
      { e: 4, expected: '16', description: 'Exponent 4 (binary 100)' },
      { e: 6, expected: '64', description: 'Exponent 6 (binary 110)' },
      { e: 9, expected: '512', description: 'Exponent 9 (binary 1001)' }
    ];

    cases.forEach(({ e, expected, description }) => {
      const result = two.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=2, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('bnPow – handling of a negative base', function () {
    const cases = [
      { e: 3, expected: '-8', description: 'odd exponent → negative result' },
      { e: 4, expected: '16', description: 'even exponent → positive result' }
    ];

    cases.forEach(({ e, expected, description }) => {
      const result = negTwo.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=-2, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('bnPow – zero as the base', function () {
    const cases = [
      { e: 5, expected: '0', description: 'positive exponent' },
      { e: 0, expected: '1', description: 'exponent zero' }
    ];

    cases.forEach(({ e, expected, description }) => {
      const result = zero.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=0, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('bnPow – one as the base', function () {
    const cases = [
      { e: 12345, expected: '1', description: 'any exponent yields ONE' }
    ];

    cases.forEach(({ e, expected, description }) => {
      const result = one.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=1, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('bnPow – large multi‑digit bases', function () {
    const cases = [
      { base: big45, e: 2, expected: '152399025', description: '12345²' },
      { base: big456789, e: 3, expected: '1881676371789154860897069', description: '123456789³' }
    ];

    cases.forEach(({ base, e, expected, description }) => {
      const result = base.pow(e);
      const expectedBI = new node_forge.jsbn.BigInteger(expected);
      assert.ok(
        result.equals(expectedBI),
        `base=${base.toString()}, e=${e} → ${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });
});
