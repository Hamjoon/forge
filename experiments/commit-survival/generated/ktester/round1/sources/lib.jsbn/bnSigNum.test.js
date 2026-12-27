const assert = require('assert');
const node_forge = require('node-forge');

// Exported constructor from the package
const BigInteger = node_forge.jsbn.BigInteger;

describe('jsbn.BigInteger.prototype.signum', function () {
  it('should return 0 for a zero value', function () {
    const bi = new BigInteger('0');
    assert.strictEqual(bi.signum(), 0);
  });

  it('should return 1 for a positive value', function () {
    const bi = new BigInteger('123456789');
    assert.strictEqual(bi.signum(), 1);
  });

  it('should return -1 for a negative value', function () {
    const positive = new BigInteger('123456789');
    const negative = positive.negate(); // create a negative BigInteger
    assert.strictEqual(negative.signum(), -1);
  });
});
