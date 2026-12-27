let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.multiplyTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // ZERO * positive number should be ZERO
        let a = new BigInteger('12345678901234567890');
        let r = new BigInteger();
        ZERO.multiplyTo(a, r);
        assert(r.equals(ZERO), 'ZERO * positive should be ZERO');

        // ZERO * negative number should be ZERO
        let b = new BigInteger('-98765432109876543210');
        r = new BigInteger();
        ZERO.multiplyTo(b, r);
        assert(r.equals(ZERO), 'ZERO * negative should be ZERO');

        // multiplyTo on non‑zero values should match the result of multiply()
        let x = new BigInteger('12345');
        let y = new BigInteger('6789');
        let r2 = new BigInteger();
        x.multiplyTo(y, r2);
        let expected = x.multiply(y);
        assert(r2.equals(expected), 'multiplyTo should produce the same result as multiply');

        done();
    });
});