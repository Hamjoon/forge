const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.add', function () {
  // Reference to the constructor for convenience
  let BigInt;

  // Sample matrix of addition test cases
  const cases = [
    {
      // 0 + 0 = 0
      'this': '0',
      a: '0',
      expected: '0',
      description: 'adding zero to zero'
    },
    {
      // 1 + 2 = 3
      'this': '1',
      a: '2',
      expected: '3',
      description: 'simple positive addition'
    },
    {
      // -5 + 10 = 5
      'this': '-5',
      a: '10',
      expected: '5',
      description: 'negative plus positive'
    },
    {
      // 999999999999999999999 + 1 = 1000000000000000000000 (carry across many digits)
      'this': '999999999999999999999',
      a: '1',
      expected: '1000000000000000000000',
      description: 'large carry propagation'
    }
  ];

  before(function () {
    // Grab the constructor once before any tests run
    BigInt = node_forge.jsbn.BigInteger;
  });

  after(function () {
    // Clean up the reference (helps garbage collection in long suites)
    BigInt = null;
  });

  it('should add two small positive integers correctly', function () {
    const a = new BigInt('2', 10);
    const b = new BigInt('3', 10);
    const sum = a.add(b);
    assert.strictEqual(sum.toString(10), '5');
  });

  it('should return the other operand when adding zero', function () {
    const zero = new BigInt('0', 10);
    const val = new BigInt('123456789', 10);
    const sum = zero.add(val);
    assert.strictEqual(sum.toString(10), '123456789');
  });

  it('should handle addition with negative numbers', function () {
    const neg = new BigInt('-5', 10);
    const pos = new BigInt('3', 10);
    const sum = neg.add(pos);
    assert.strictEqual(sum.toString(10), '-2');
  });

  it('should correctly add numbers that cause a carry across digit boundaries', function () {
    // 0xFFFFFFFFFFFFFFFF + 0x1 = 0x10000000000000000
    const a = new BigInt('FFFFFFFFFFFFFFFF', 16);
    const b = new BigInt('1', 16);
    const sum = a.add(b);
    assert.strictEqual(sum.toString(16).toUpperCase(), '10000000000000000');
  });

  it('should correctly add two large decimal numbers', function () {
    const a = new BigInt('123456789012345678901234567890', 10);
    const b = new BigInt('987654321098765432109876543210', 10);
    const sum = a.add(b);
    // Expected: 1111111110111111111011111111100
    assert.strictEqual(
      sum.toString(10),
      '1111111110111111111011111111100'
    );
  });

  it('adds numbers correctly for all matrix entries', function () {
    cases.forEach(function (tc) {
      // Create the two operands using base‑10 (the default radix for the test data)
      const x = new BigInt(tc['this'], 10);
      const y = new BigInt(tc.a, 10);

      // Perform the addition using the prototype method
      const result = x.add(y);

      // Verify the decimal string matches the expected value
      assert.strictEqual(
        result.toString(10),
        tc.expected,
        `Failed case: ${tc.description}`
      );
    });
  });
});
