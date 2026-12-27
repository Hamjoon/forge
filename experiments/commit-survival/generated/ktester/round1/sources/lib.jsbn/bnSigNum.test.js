const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.signum', function () {
  let positive, negative, zero;

  // Runs once before all tests in this block
  before(function () {
    // No global setup required for this suite
  });

  // Runs before each test – create fresh BigInteger instances
  beforeEach(function () {
    // Positive number
    positive = new node_forge.jsbn.BigInteger('123', 10);
    // Negative number
    negative = new node_forge.jsbn.BigInteger('-456', 10);
    // Zero – use string form to avoid the rng‑dependent numeric constructor
    zero = new node_forge.jsbn.BigInteger('0', 10);
  });

  // Runs after each test – clean up references
  afterEach(function () {
    positive = null;
    negative = null;
    zero = null;
  });

  // Runs once after all tests in this block
  after(function () {
    // No global teardown required for this suite
  });

  it('should return 1 for positive numbers', function () {
    const result = positive.signum(); // invoke the method under test
    assert.strictEqual(result, 1, 'signum of a positive integer should be 1');
  });

  it('should return -1 for negative numbers', function () {
    const result = negative.signum();
    assert.strictEqual(result, -1, 'signum of a negative integer should be -1');
  });

  it('should return 0 for zero', function () {
    const result = zero.signum();
    assert.strictEqual(result, 0, 'signum of zero should be 0');
  });

  it('should return the correct signum for positive, negative and zero values', function () {
    const cases = [
      {
        // Positive integer
        create: () => new node_forge.jsbn.BigInteger('123', 10),
        expected: 1,
        description: 'Positive integer should return signum 1'
      },
      {
        // Negative integer
        create: () => new node_forge.jsbn.BigInteger('-456', 10),
        expected: -1,
        description: 'Negative integer should return signum -1'
      },
      {
        // Zero
        create: () => new node_forge.jsbn.BigInteger('0', 10),
        expected: 0,
        description: 'Zero should return signum 0'
      }
    ];

    // Execute each case independently
    cases.forEach(({ create, expected, description }) => {
      const bi = create();          // fresh instance for the case
      const result = bi.signum();   // invoke the focal method
      assert.strictEqual(result, expected, description);
    });
  });
});
