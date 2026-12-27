let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.fromNumber', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // deterministic RNG that always returns 0xFF for every byte
        const rng = {
            nextBytes: function (arr) {
                for (let i = 0; i < arr.length; ++i) {
                    arr[i] = 0xFF;
                }
            }
        };

        // ---- Test the "else" branch (a, RNG) ----
        // a = 8 bits, RNG = deterministic
        const bi1 = new BigInteger();
        bi1.fromNumber(8, rng);
        // With a = 8, the algorithm creates a 2‑byte array, clears the low 3 bits of the first byte,
        // then fills both bytes with 0xFF. After clearing, the first byte becomes 0, so the value is 0xFF = 255.
        assert.strictEqual(bi1.toString(10), '255');

        // ---- Test the "if" branch (a, certainty, RNG) ----
        // a = 16 bits, certainty = 5, RNG = deterministic
        const bi2 = new BigInteger();
        bi2.fromNumber(16, 5, rng);

        // The result must be an odd probable prime with the most‑significant bit set (bitLength == 16)
        // `jsbn` does not expose an `isOdd` method, so we check that it is *not* even.
        assert.ok(!bi2.isEven(), 'Result should be odd');
        assert.strictEqual(bi2.bitLength(), 16, 'Bit length should be 16');
        assert.ok(bi2.isProbablePrime(5), 'Result should be a probable prime with certainty 5');

        done();
    });
});