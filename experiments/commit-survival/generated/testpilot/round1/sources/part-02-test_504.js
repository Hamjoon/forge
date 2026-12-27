let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.modPowInt', function(done) {
        // Shortcut references
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;
        const ONE = BigInteger.ONE;

        // Choose a non‑zero modulus
        const modulus = new BigInteger('123456789');

        // 0^0 mod m should be 1 (as per jsbn implementation)
        const resultZeroExpZero = ZERO.modPowInt(0, modulus);
        assert(resultZeroExpZero.equals(ONE), '0^0 mod m should equal 1');

        // 0^positiveExponent mod m should be 0
        const positiveExp = 7; // any positive integer
        const resultPositiveExp = ZERO.modPowInt(positiveExp, modulus);
        assert(resultPositiveExp.equals(ZERO), `0^${positiveExp} mod m should equal 0`);

        done();
    });
});