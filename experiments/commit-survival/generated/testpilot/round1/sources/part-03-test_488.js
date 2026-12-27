let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.millerRabin', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // ZERO is not a prime, Miller‑Rabin should return false
        assert.strictEqual(BigInteger.ZERO.millerRabin(5), false);

        // A small known prime (7) should be reported as prime
        const prime = new BigInteger('7');
        assert.strictEqual(prime.millerRabin(5), true);

        // A small known composite (9) should be reported as composite
        const composite = new BigInteger('9');
        assert.strictEqual(composite.millerRabin(5), false);

        done();
    });
});