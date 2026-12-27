let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.prime.generateProbablePrime', function(done) {
        // generate a small (but still reasonably sized) prime for speed
        const bits = 64;
        node_forge.prime.generateProbablePrime(bits, {}, function(err, prime) {
            // ensure no error and a prime was returned
            assert.ifError(err);
            assert(prime, 'Prime should be defined');

            // the generated number should have the requested bit length
            // (the most significant bit must be set, so bitLength === bits)
            assert.strictEqual(prime.bitLength(), bits, `Prime should be ${bits} bits`);

            // verify that the number is indeed (probable) prime
            node_forge.prime.isProbablePrime(prime, function(err2, isPrime) {
                assert.ifError(err2);
                assert(isPrime, 'Generated number should be a probable prime');
                done();
            });
        });
    });
});