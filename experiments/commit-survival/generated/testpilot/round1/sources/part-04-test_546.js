let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.multiplyLowerTo', function(done) {
        // Shortcut to the BigInteger class
        const BigInteger = node_forge.jsbn.BigInteger;

        // Test 1: ZERO multiplied by any number should give ZERO regardless of n
        const a = new BigInteger('12345678901234567890');
        const n1 = 5; // arbitrary n
        const r1 = new BigInteger();
        // Call the method on ZERO
        BigInteger.ZERO.multiplyLowerTo(a, n1, r1);
        // r1 should be zero
        assert.strictEqual(r1.compareTo(BigInteger.ZERO), 0, 'ZERO * a should be ZERO');

        // Test 2: multiplyLowerTo with a sufficiently large n should equal full multiplication
        const x = new BigInteger('12345678901234567890');
        const y = new BigInteger('98765432109876543210');
        // Compute full product using the regular multiply method
        const fullProduct = x.multiply(y);
        // Choose n large enough to hold the full product (t = number of used words)
        const n2 = fullProduct.t + 1;
        const r2 = new BigInteger();
        // Perform lower-to multiplication
        x.multiplyLowerTo(y, n2, r2);
        // The result should match the full product
        assert.strictEqual(r2.compareTo(fullProduct), 0, 'multiplyLowerTo with sufficient n should equal full multiplication');

        done();
    });
});