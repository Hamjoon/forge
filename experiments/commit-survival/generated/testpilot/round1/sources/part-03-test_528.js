let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.prime.generateProbablePrime', function(done) {
        // Prime generation can be slow, especially for larger bit sizes.
        this.timeout(15000);

        const bits = 256; // a size that runs quickly in a test environment

        // Call the API with the default options.
        node_forge.prime.generateProbablePrime(bits, function(err, num) {
            try {
                // No error should be returned.
                assert.ifError(err);

                // The result should be a forge BigInteger.
                assert.ok(num, 'prime should be defined');

                // Verify the bit length is within the expected range.
                const bitLength = num.bitLength();
                assert.ok(
                    bitLength >= bits - 1 && bitLength <= bits,
                    `bitLength ${bitLength} not within expected range`
                );

                // A prime (except 2) must be odd.
                // forge's BigInteger does not have an isOdd() method, but it does have isEven().
                assert.ok(!num.isEven(), 'prime should be odd');

                // Run a quick probable‑prime check using forge's helper.
                node_forge.prime.isProbablePrime(num, function(err2, result) {
                    try {
                        assert.ifError(err2);
                        assert.ok(result, 'generated number should be a probable prime');
                        done();
                    } catch (e) {
                        done(e);
                    }
                });
            } catch (e) {
                done(e);
            }
        });
    });
});