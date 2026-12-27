let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.or', function(done) {
        // Shortcut to the BigInteger class
        const BigInteger = node_forge.jsbn.BigInteger;

        // Test 1: ZERO OR ZERO should be ZERO
        let resultZero = BigInteger.ZERO.or(BigInteger.ZERO);
        assert.ok(resultZero.equals(BigInteger.ZERO), 'ZERO.or(ZERO) should be ZERO');

        // Test 2: ZERO OR a positive integer should equal that integer
        let a = new BigInteger('12345678901234567890', 10);
        let resultA = BigInteger.ZERO.or(a);
        assert.ok(resultA.equals(a), 'ZERO.or(a) should equal a for positive a');
        assert.notStrictEqual(resultA, a, 'Result should be a new instance, not the same object');

        // Test 3: ZERO OR a negative integer (two’s‑complement representation)
        // In jsbn negative numbers are represented using two's complement.
        // Create a negative number by using the sign flag.
        let neg = new BigInteger('-987654321', 10);
        let resultNeg = BigInteger.ZERO.or(neg);
        assert.ok(resultNeg.equals(neg), 'ZERO.or(neg) should equal neg for negative numbers');
        assert.notStrictEqual(resultNeg, neg, 'Result should be a new instance, not the same object');

        // Test 4: ZERO OR a large hexadecimal number
        let hexStr = 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF';
        let bigHex = new BigInteger(hexStr, 16);
        let resultHex = BigInteger.ZERO.or(bigHex);
        assert.ok(resultHex.equals(bigHex), 'ZERO.or(bigHex) should equal bigHex for large values');
        assert.notStrictEqual(resultHex, bigHex, 'Result should be a new instance, not the same object');

        done();
    });
});