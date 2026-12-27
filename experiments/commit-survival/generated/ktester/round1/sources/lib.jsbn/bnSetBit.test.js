const assert = require('assert');
const node_forge = require('node-forge');

describe('jsbn.BigInteger.prototype.setBit', function () {
  let BigInteger;

  // Load the constructor once for all tests
  before(function () {
    BigInteger = node_forge.jsbn.BigInteger;
  });

  // No per‑test state is required, but the hooks are kept for completeness
  beforeEach(function () { });
  afterEach(function () { });
  after(function () { });

  it('should set the least‑significant bit on zero', function () {
    const zero = new BigInteger(0);
    const result = zero.setBit(0);
    // 0b1 == 1
    assert.strictEqual(result.intValue(), 1);
    // original value must stay unchanged
    assert.strictEqual(zero.intValue(), 0);
  });

  it('should set a higher bit on zero', function () {
    const zero = new BigInteger(0);
    const result = zero.setBit(5); // 2^5 = 32
    assert.strictEqual(result.intValue(), 32);
    assert.strictEqual(zero.intValue(), 0);
  });

  it('should leave the value unchanged when the bit is already set', function () {
    // 5 = 0b101 (bits 0 and 2 set)
    const five = new BigInteger(5);
    const result = five.setBit(0); // bit 0 already set
    assert.strictEqual(result.intValue(), 5);
    // original unchanged
    assert.strictEqual(five.intValue(), 5);
  });

  it('should correctly set a bit beyond the internal digit size (DB = 28)', function () {
    const zero = new BigInteger(0);
    const bit = 30; // greater than DB, should produce 2^30
    const result = zero.setBit(bit);
    // 2^30 = 1073741824
    assert.strictEqual(result.intValue(), 1073741824);
    assert.strictEqual(zero.intValue(), 0);
  });
});
