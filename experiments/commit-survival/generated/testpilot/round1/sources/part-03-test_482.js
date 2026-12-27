let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.bitwiseTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Create a non‑zero BigInteger for testing
        const a = new BigInteger('123456789'); // decimal representation

        // ---- AND operation (0 & a should be 0) ----
        const rAnd = new BigInteger();
        ZERO.bitwiseTo(a, (x, y) => x & y, rAnd);
        // rAnd should be exactly ZERO
        assert.strictEqual(rAnd.compareTo(BigInteger.ZERO), 0, 'ZERO AND a should be ZERO');

        // ---- OR operation (0 | a should be a) ----
        const rOr = new BigInteger();
        ZERO.bitwiseTo(a, (x, y) => x | y, rOr);
        // rOr should equal a
        assert.strictEqual(rOr.compareTo(a), 0, 'ZERO OR a should be a');

        // ---- XOR operation (0 ^ a should be a) ----
        const rXor = new BigInteger();
        ZERO.bitwiseTo(a, (x, y) => x ^ y, rXor);
        // rXor should equal a
        assert.strictEqual(rXor.compareTo(a), 0, 'ZERO XOR a should be a');

        done();
    });
});