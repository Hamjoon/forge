const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.divRemTo', function () {
  let jsbn;
  let BigInteger;

  // Runs once before all tests
  before(function () {
    // Grab the jsbn namespace and the constructor from the package
    jsbn = node_forge.jsbn;
    BigInteger = jsbn.BigInteger;
    // sanity check that the exported objects exist
    assert.ok(jsbn);
    assert.ok(BigInteger);
  });

  // Runs before each test – create fresh instances if needed
  beforeEach(function () {
    // No shared mutable state needed for these tests
  });

  // Runs after each test – clean up any references
  afterEach(function () {
    // Nothing to clean up in this simple suite
  });

  // Runs once after all tests
  after(function () {
    // No global teardown required
  });

  it('should compute correct quotient and remainder for a > b', function () {
    const a = new BigInteger('12345', 10);
    const b = new BigInteger('123', 10);
    const q = new BigInteger(); // empty BigInteger for quotient
    const r = new BigInteger(); // empty BigInteger for remainder

    a.divRemTo(b, q, r);

    assert.strictEqual(q.toString(10), '100');
    assert.strictEqual(r.toString(10), '45');
  });

  it('should return quotient zero and remainder equal to dividend when dividend < divisor', function () {
    const a = new BigInteger('50', 10);
    const b = new BigInteger('100', 10);
    const q = new BigInteger(); // empty BigInteger for quotient
    const r = new BigInteger(); // empty BigInteger for remainder

    a.divRemTo(b, q, r);

    assert.strictEqual(q.toString(10), '0');
    assert.strictEqual(r.toString(10), '50');
  });

  it('should work when quotient argument is null (only remainder is needed)', function () {
    const a = new BigInteger('100', 10);
    const b = new BigInteger('30', 10);
    const r = new BigInteger(); // empty BigInteger for remainder

    const ret = a.divRemTo(b, null, r);

    // The method does not return a value; we just ensure it didn't throw
    assert.strictEqual(ret, undefined);
    assert.strictEqual(r.toString(10), '10');
  });

  it('should gracefully handle division by zero (no exception, returns undefined)', function () {
    const a = new BigInteger('10', 10);
    const zero = new BigInteger('0', 10);
    const q = new BigInteger(); // empty BigInteger for quotient
    const r = new BigInteger(); // empty BigInteger for remainder

    const ret = a.divRemTo(zero, q, r);

    // According to the implementation, the function returns early with no changes
    assert.strictEqual(ret, undefined);
    // q and r should remain representing zero
    assert.strictEqual(q.toString(10), '0');
    assert.strictEqual(r.toString(10), '0');
  });
});
