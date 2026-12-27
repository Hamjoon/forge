let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.xor', function(done) {
        // XOR with a non‑zero BigInteger should return the same value
        let a = new node_forge.jsbn.BigInteger('12345678901234567890');
        let result = node_forge.jsbn.BigInteger.ZERO.xor(a);
        assert.strictEqual(result.toString(), a.toString());

        // XOR of ZERO with ZERO should still be ZERO
        let zero = node_forge.jsbn.BigInteger.ZERO;
        let resultZero = zero.xor(zero);
        assert.strictEqual(resultZero.toString(), '0');

        done();
    });
});