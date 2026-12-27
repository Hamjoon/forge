let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
  it('test node-forge.jsbn.BigInteger.compareTo sign handling', function (done) {
    const BigInteger = node_forge.jsbn.BigInteger;
    const ZERO = BigInteger.ZERO;

    const pos = new BigInteger('12345');
    const neg = new BigInteger('-12345');

    // Helper that normalises the result of compareTo to -1, 0, or 1
    const signOfCompare = (a, b) => {
      const r = a.compareTo(b);
      // In some versions compareTo may return a BigInteger, in others a Number.
      if (typeof r === 'object' && r !== null && typeof r.sign === 'function') {
        // r is a BigInteger – use its sign() method.
        return r.sign();
      }
      // Otherwise treat it as a numeric value.
      return Math.sign(Number(r));
    };

    // ZERO vs ZERO
    assert.strictEqual(signOfCompare(ZERO, ZERO), 0);

    // ZERO vs positive
    assert.strictEqual(signOfCompare(ZERO, pos), -1);
    // ZERO vs negative
    assert.strictEqual(signOfCompare(ZERO, neg), 1);

    // positive vs ZERO
    assert.strictEqual(signOfCompare(pos, ZERO), 1);
    // negative vs ZERO
    assert.strictEqual(signOfCompare(neg, ZERO), -1);

    // positive vs larger positive
    const largerPos = new BigInteger('99999');
    assert.strictEqual(signOfCompare(pos, largerPos), -1);
    // larger positive vs smaller positive
    assert.strictEqual(signOfCompare(largerPos, pos), 1);

    // negative vs more negative
    const moreNeg = new BigInteger('-99999');
    // -12345 > -99999, so compareTo should be positive
    assert.strictEqual(signOfCompare(neg, moreNeg), 1);
    // more negative vs negative
    assert.strictEqual(signOfCompare(moreNeg, neg), -1);

    done();
  });
});