const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.subtract', function () {
  let BigInteger;
  let a, b, result;

  // Runs once before all tests
  before(function () {
    // Grab the constructor exported by node‑forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Runs before each individual test
  beforeEach(function () {
    a = null;
    b = null;
    result = null;
  });

  // Runs after each individual test
  afterEach(function () {
    // Clear references – not strictly required but keeps the sandbox tidy
    a = b = result = null;
  });

  // Runs once after all tests have finished
  after(function () {
    // No global teardown needed for this suite
  });

  it('should subtract two positive integers correctly', function () {
    a = new BigInteger('12345', 10);
    b = new BigInteger('6789', 10);
    result = a.subtract(b);
    assert.strictEqual(result.toString(), '5556');
  });

  it('should handle subtraction that results in zero', function () {
    a = new BigInteger('1000', 10);
    b = new BigInteger('1000', 10);
    result = a.subtract(b);
    assert.strictEqual(result.toString(), '0');
  });

  it('should produce a negative result when the minuend is smaller than the subtrahend', function () {
    a = new BigInteger('42', 10);
    b = new BigInteger('100', 10);
    result = a.subtract(b);
    assert.strictEqual(result.toString(), '-58');
  });

  it('should work with large numbers spanning multiple digits', function () {
    // 2^100 - 1 expressed as a decimal string
    const bigStr = '1267650600228229401496703205375';
    a = new BigInteger(bigStr, 10);
    b = new BigInteger('1', 10);
    result = a.subtract(b);
    assert.strictEqual(result.toString(), '1267650600228229401496703205374');
  });

  it('should not mutate the original operands', function () {
    a = new BigInteger('5000', 10);
    b = new BigInteger('1234', 10);
    const aClone = a.clone();
    const bClone = b.clone();

    result = a.subtract(b);

    // The original objects must stay unchanged
    assert.strictEqual(a.toString(), aClone.toString());
    assert.strictEqual(b.toString(), bClone.toString());
  });
});
