const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.gcd', function () {
  // No global setup required for jsbn
  before(function () {});

  beforeEach(function () {});

  afterEach(function () {});

  after(function () {});

  it('should compute the GCD of two positive integers', function () {
    const a = new node_forge.jsbn.BigInteger('48');
    const b = new node_forge.jsbn.BigInteger('18');
    const result = a.gcd(b);
    const expected = new node_forge.jsbn.BigInteger('6');
    assert.ok(result.equals(expected), `Expected GCD to be 6, got ${result.toString()}`);
  });

  it('should handle negative inputs correctly (sign is ignored)', function () {
    const a = new node_forge.jsbn.BigInteger('-48');
    const b = new node_forge.jsbn.BigInteger('18');
    const result = a.gcd(b);
    const expected = new node_forge.jsbn.BigInteger('6');
    assert.ok(result.equals(expected), `Expected GCD to be 6, got ${result.toString()}`);
  });

  it('should return the absolute value when one operand is zero', function () {
    const zero = new node_forge.jsbn.BigInteger('0');
    const n = new node_forge.jsbn.BigInteger('12345');
    const result1 = zero.gcd(n);
    const result2 = n.gcd(zero);
    const expected = n.abs(); // abs() returns a non‑negative copy
    assert.ok(result1.equals(expected), `GCD(0, n) should be |n|`);
    assert.ok(result2.equals(expected), `GCD(n, 0) should be |n|`);
  });

  it('should return 1 for two coprime numbers', function () {
    const a = new node_forge.jsbn.BigInteger('17');
    const b = new node_forge.jsbn.BigInteger('31');
    const result = a.gcd(b);
    const expected = new node_forge.jsbn.BigInteger('1');
    assert.ok(result.equals(expected), `Expected GCD to be 1, got ${result.toString()}`);
  });

  it('should correctly compute the GCD for a variety of inputs', function () {
    const cases = [
      {
        description: 'Both positive, one is a multiple of the other (48, 18) → GCD = 6',
        a: '48',
        b: '18',
        expected: '6'
      },
      {
        description: 'Coprime positive numbers (17, 31) → GCD = 1',
        a: '17',
        b: '31',
        expected: '1'
      },
      {
        description: 'First operand zero, second positive → GCD = second operand',
        a: '0',
        b: '12345',
        expected: '12345'
      },
      {
        description: 'Both operands zero → GCD = 0 (edge case)',
        a: '0',
        b: '0',
        expected: '0'
      },
      {
        description: 'One operand negative, result should be positive (-48, 18) → GCD = 6',
        a: '-48',
        b: '18',
        expected: '6'
      },
      {
        description: 'Large numbers with a small common divisor (12345678901234567890, 9876543210) → GCD = 90',
        a: '12345678901234567890',
        b: '9876543210',
        expected: '90'
      },
      {
        description: 'Powers of two: 2^100 and 2^50 → GCD = 2^50',
        a: '1267650600228229401496703205376', // 2^100
        b: '1125899906842624',               // 2^50
        expected: '1125899906842624'
      },
      {
        description: 'Both operands equal → GCD equals the operand (123456789, 123456789)',
        a: '123456789',
        b: '123456789',
        expected: '123456789'
      }
    ];

    cases.forEach(({ description, a, b, expected }) => {
      const biA = new BigInteger(a);
      const biB = new BigInteger(b);
      const result = biA.gcd(biB);
      const expectedBi = new BigInteger(expected);
      assert.ok(
        result.equals(expectedBi),
        `${description}: expected ${expected}, got ${result.toString()}`
      );
    });
  });

  it('should throw TypeError when called with invalid `this` or argument', function () {
    const cases = [
      {
        description: 'Calling gcd with a non‑BigInteger `this` context (plain object)',
        thisObj: {}, // plain object, not a BigInteger
        arg: new BigInteger('123')
      },
      {
        description: 'Passing `null` as the argument',
        thisObj: new BigInteger('456'),
        arg: null
      },
      {
        description: 'Passing a plain string instead of a BigInteger as argument',
        thisObj: new BigInteger('456'),
        arg: 'notABigInt'
      }
    ];

    cases.forEach(({ description, thisObj, arg }) => {
      assert.throws(
        () => {
          // Directly invoke the prototype method with the supplied context.
          BigInteger.prototype.gcd.call(thisObj, arg);
        },
        TypeError,
        `${description}: expected TypeError`
      );
    });
  });
});
