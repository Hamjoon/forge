let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.divideAndRemainder', function(done) {
        // Non‑zero positive divisor
        const divisor = new node_forge.jsbn.BigInteger('12345678901234567890');
        const result = node_forge.jsbn.BigInteger.ZERO.divideAndRemainder(divisor);
        // Verify result shape
        assert.strictEqual(Array.isArray(result), true);
        assert.strictEqual(result.length, 2);
        // Quotient and remainder should both be zero
        const zero = node_forge.jsbn.BigInteger.ZERO;
        assert.strictEqual(result[0].compareTo(zero), 0);
        assert.strictEqual(result[1].compareTo(zero), 0);
        // Also test with a negative divisor
        const negDivisor = new node_forge.jsbn.BigInteger('-987654321');
        const resultNeg = node_forge.jsbn.BigInteger.ZERO.divideAndRemainder(negDivisor);
        assert.strictEqual(resultNeg[0].compareTo(zero), 0);
        assert.strictEqual(resultNeg[1].compareTo(zero), 0);
        done();
    });
});