let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.compareTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        const pos = new BigInteger('12345');
        const neg = new BigInteger('-12345');

        // ZERO vs ZERO
        assert.strictEqual(ZERO.compareTo(ZERO), 0);

        // ZERO vs positive
        assert.strictEqual(ZERO.compareTo(pos), -1);
        // ZERO vs negative
        assert.strictEqual(ZERO.compareTo(neg), 1);

        // positive vs ZERO
        assert.strictEqual(pos.compareTo(ZERO), 1);
        // negative vs ZERO
        assert.strictEqual(neg.compareTo(ZERO), -1);

        // positive vs larger positive
        const largerPos = new BigInteger('99999');
        assert.strictEqual(pos.compareTo(largerPos), -1);
        // larger positive vs smaller positive
        assert.strictEqual(largerPos.compareTo(pos), 1);

        // negative vs more negative
        const moreNeg = new BigInteger('-99999');
        // -12345 > -99999, so compareTo should be positive
        assert.strictEqual(neg.compareTo(moreNeg), 1);
        // more negative vs negative
        assert.strictEqual(moreNeg.compareTo(neg), -1);

        done();
    });
});