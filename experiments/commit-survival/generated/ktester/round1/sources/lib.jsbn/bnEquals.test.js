const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.equals', function () {
  // Will hold the constructor and test instances
  let BigInteger;
  let a, b, c;

  // Suite‑wide initialization
  before(function () {
    // Grab the BigInteger constructor exported by node‑forge
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // Fresh objects for every test case
  beforeEach(function () {
    // Two identical numbers and one different number
    a = new BigInteger('12345678901234567890', 10);
    b = new BigInteger('12345678901234567890', 10);
    c = new BigInteger('98765432109876543210', 10);
  });

  // Reset instance references after each test
  afterEach(function () {
    a = b = c = null;
  });

  // Suite‑wide teardown
  after(function () {
    BigInteger = null;
  });

  it('should return true when comparing two identical BigIntegers', function () {
    assert.strictEqual(a.equals(b), true);
  });

  it('should return true when comparing a BigInteger with itself', function () {
    assert.strictEqual(a.equals(a), true);
  });

  it('should return false when comparing different BigIntegers', function () {
    assert.strictEqual(a.equals(c), false);
  });
});
