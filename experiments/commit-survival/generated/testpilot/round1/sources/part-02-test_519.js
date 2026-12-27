let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.equals', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // ZERO should equal itself
        assert.strictEqual(zero.equals(BigInteger.ZERO), true);

        // ZERO should equal a newly constructed zero
        assert.strictEqual(zero.equals(new BigInteger('0')), true);

        // ZERO should NOT equal a positive number
        assert.strictEqual(zero.equals(new BigInteger('1')), false);

        // ZERO should NOT equal a negative number
        assert.strictEqual(zero.equals(new BigInteger('-1')), false);

        // ZERO should equal the result of a subtraction that yields zero
        const a = new BigInteger('12345678901234567890');
        const b = new BigInteger('12345678901234567890');
        const diff = a.subtract(b);
        assert.strictEqual(zero.equals(diff), true);

        done();
    });
});