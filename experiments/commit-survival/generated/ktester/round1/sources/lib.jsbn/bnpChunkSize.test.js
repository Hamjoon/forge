const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.chunkSize', function () {
  // Variable to hold a BigInteger instance for each test
  let bigInt;

  // Runs once before all tests in this block
  before(function () {
    // No global setup required for this simple method
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create a fresh BigInteger instance for isolation
    // The constructor without arguments creates an empty (zero) BigInteger
    bigInt = new node_forge.jsbn.BigInteger();
  });

  // Runs after each individual test
  afterEach(function () {
    // Clean up the reference
    bigInt = null;
  });

  // Runs once after all tests in this block have finished
  after(function () {
    // No global teardown needed
  });

  // Example test cases for the chunkSize method
  it('should return the correct chunk size for radix 2', function () {
    const expected = Math.floor(Math.LN2 * bigInt.DB / Math.log(2));
    const actual = bigInt.chunkSize(2);
    assert.strictEqual(actual, expected);
  });

  it('should return the correct chunk size for radix 16', function () {
    const expected = Math.floor(Math.LN2 * bigInt.DB / Math.log(16));
    const actual = bigInt.chunkSize(16);
    assert.strictEqual(actual, expected);
  });

  it('should handle non‑integer radices gracefully (e.g., 10)', function () {
    const expected = Math.floor(Math.LN2 * bigInt.DB / Math.log(10));
    const actual = bigInt.chunkSize(10);
    assert.strictEqual(actual, expected);
  });
});
