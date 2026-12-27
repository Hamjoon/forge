let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.divideAndRemainder', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const a = new node_forge.jsbn.BigInteger('12345');

        // ZERO divided by a non‑zero number should give quotient 0 and remainder 0
        const result = zero.divideAndRemainder(a);
        assert.strictEqual(result.length, 2);
        const [quotient, remainder] = result;
        assert.strictEqual(quotient.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
        assert.strictEqual(remainder.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);

        // ZERO divided by ZERO – node‑forge returns [0, 0] rather than throwing
        const zeroZeroResult = zero.divideAndRemainder(node_forge.jsbn.BigInteger.ZERO);
        assert.strictEqual(zeroZeroResult.length, 2);
        const [qZero, rZero] = zeroZeroResult;
        assert.strictEqual(qZero.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);
        assert.strictEqual(rZero.compareTo(node_forge.jsbn.BigInteger.ZERO), 0);

        done();
    });
});