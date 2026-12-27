let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.modInverse', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        // Helper to create a BigInteger from a decimal string
        const make = (s) => new BigInteger(s);
        // Test with an odd modulus
        let oddMod = make('7');
        let invOdd = BigInteger.ZERO.modInverse(oddMod);
        assert(invOdd.equals(BigInteger.ZERO), 'ZERO.modInverse(odd) should be ZERO');

        // Test with an even modulus (early return case)
        let evenMod = make('8');
        let invEven = BigInteger.ZERO.modInverse(evenMod);
        assert(invEven.equals(BigInteger.ZERO), 'ZERO.modInverse(even) should be ZERO');

        // Test with modulus zero (invalid modulus)
        let zeroMod = make('0');
        let invZero = BigInteger.ZERO.modInverse(zeroMod);
        assert(invZero.equals(BigInteger.ZERO), 'ZERO.modInverse(0) should be ZERO');

        done();
    });
});