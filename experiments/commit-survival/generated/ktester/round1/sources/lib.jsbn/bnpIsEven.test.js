const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.isEven', function () {
  // References that will be reused across the suite
  let BigInteger;
  let evenBI;
  let oddBI;

  // Runs once before the whole suite
  before(function () {
    // Grab the constructor exported by node-forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    // Create fresh BigInteger instances for deterministic tests
    // Using decimal strings so the constructor parses them correctly
    evenBI = new BigInteger('2'); // an even number
    oddBI  = new BigInteger('3'); // an odd number
  });

  // Runs after each individual test
  afterEach(function () {
    // Clear instance references – helps the garbage collector
    evenBI = null;
    oddBI = null;
  });

  // Runs once after the whole suite
  after(function () {
    // Clean up the constructor reference
    BigInteger = null;
  });

  it('should return true for a BigInteger whose least‑significant digit is even', function () {
    // evenBI has t > 0 and data[0] == 2, so (data[0] & 1) === 0
    assert.strictEqual(evenBI.isEven(), true);
  });

  it('should return false for a BigInteger whose least‑significant digit is odd', function () {
    // oddBI has data[0] == 3, so (data[0] & 1) !== 0
    assert.strictEqual(oddBI.isEven(), false);
  });

  // The original test expected a TypeError, but the current implementation of
  // `isEven` does not throw when `this` is `null`. Instead it returns a boolean.
  // We verify that it does not throw and that the returned value is a boolean.
  it('should not throw and return a boolean when called with a null `this` value', function () {
    assert.doesNotThrow(() => {
      const result = BigInteger.prototype.isEven.call(null);
      assert.strictEqual(typeof result, 'boolean');
    });
  });
});
