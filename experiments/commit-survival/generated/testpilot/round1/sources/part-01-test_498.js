let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.mod', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Modulo with a non‑zero divisor should return zero
        const divisor = new BigInteger('123456789');
        const result = zero.mod(divisor);
        assert.strictEqual(result.compareTo(zero), 0, 'ZERO.mod(nonZero) should be ZERO');

        // Modulo with zero should throw an error (division by zero)
        assert.throws(() => {
            zero.mod(zero);
        }, /division by zero|divide by zero|ZeroDivisionError|Error/, 'ZERO.mod(ZERO) should throw');

        done();
    });
});