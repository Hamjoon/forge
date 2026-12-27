let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.bitwiseTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Create a non‑zero BigInteger for testing
        const a = new BigInteger('123456789abcdef', 16); // arbitrary large number

        // Helper bitwise operation functions
        const opAnd = (x, y) => x & y;
        const opOr  = (x, y) => x | y;
        const opXor = (x, y) => x ^ y;

        // AND: ZERO & a should be ZERO
        const rAnd = new BigInteger();
        const retAnd = ZERO.bitwiseTo(a, opAnd, rAnd);
        assert.strictEqual(retAnd, rAnd, 'bitwiseTo should return the result object');
        assert.strictEqual(rAnd.compareTo(BigInteger.ZERO), 0, 'ZERO AND a should be ZERO');

        // OR: ZERO | a should be a
        const rOr = new BigInteger();
        ZERO.bitwiseTo(a, opOr, rOr);
        assert.strictEqual(rOr.compareTo(a), 0, 'ZERO OR a should equal a');

        // XOR: ZERO ^ a should be a
        const rXor = new BigInteger();
        ZERO.bitwiseTo(a, opXor, rXor);
        assert.strictEqual(rXor.compareTo(a), 0, 'ZERO XOR a should equal a');

        done();
    });
});