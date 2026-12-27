let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.millerRabin', function(done) {
        // Obtain the constant ZERO BigInteger
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Perform a Miller‑Rabin primality test with a reasonable number of iterations
        const isPrime = zero.millerRabin(5);
        // Zero is not a prime number, so the result must be false
        assert.strictEqual(isPrime, false);
        done();
    });
});