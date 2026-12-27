const assert = require('assert');
const node_forge = require('node-forge');

const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.bitCount', function () {
  // Helper to count bits in a binary string
  function countOnes(str) {
    return (str.match(/1/g) || []).length;
  }

  // Instances used in the tests
  let zero, one, five, fifteen, max32, bigNum;

  before(function () {
    // Runs once before all tests – nothing to initialise globally.
  });

  beforeEach(function () {
    // Create fresh BigInteger objects before each test case.
    // Use string arguments to avoid the constructor overload that expects a RNG.
    zero   = new BigInteger('0');
    one    = new BigInteger('1');
    five   = new BigInteger('5');          // 0b101
    fifteen= new BigInteger('15');        // 0b1111
    max32  = new BigInteger('4294967295'); // 0xFFFFFFFF, 32 ones
    // A larger number to ensure the algorithm works across multiple digits.
    bigNum = new BigInteger('12345678901234567890');
  });

  afterEach(function () {
    // Clean up references – not strictly required but mirrors typical pattern.
    zero = one = five = fifteen = max32 = bigNum = null;
  });

  after(function () {
    // Runs once after all tests – nothing to clean up.
  });

  it('should return 0 for the integer 0', function () {
    assert.strictEqual(zero.bitCount(), 0);
  });

  it('should return 1 for the integer 1', function () {
    assert.strictEqual(one.bitCount(), 1);
  });

  it('should correctly count bits for a small odd number (5)', function () {
    // 5 = 0b101 → 2 set bits
    assert.strictEqual(five.bitCount(), 2);
  });

  it('should correctly count bits for a small even number (15)', function () {
    // 15 = 0b1111 → 4 set bits
    assert.strictEqual(fifteen.bitCount(), 4);
  });

  it('should correctly count bits for the maximum 32‑bit unsigned value', function () {
    // 0xFFFFFFFF has 32 bits set
    assert.strictEqual(max32.bitCount(), 32);
  });

  it('should match the count of ones in the binary string representation for a large number', function () {
    const binaryStr = bigNum.toString(2); // base‑2 string
    const expected = countOnes(binaryStr);
    assert.strictEqual(bigNum.bitCount(), expected);
  });

  it('should be consistent with repeated calls (idempotent)', function () {
    const first = five.bitCount();
    const second = five.bitCount();
    assert.strictEqual(first, second);
  });

  // Removed the undefined “cases” test – it referenced a variable that does not exist.
});
