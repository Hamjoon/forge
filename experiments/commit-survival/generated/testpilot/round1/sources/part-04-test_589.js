let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.multiply', function(done) {
        // Create a non‑zero BigInteger
        let a = new node_forge.jsbn.BigInteger('12345678901234567890');
        // Multiply ZERO by a
        let result = node_forge.jsbn.BigInteger.ZERO.multiply(a);
        // The result should be ZERO
        assert(result.equals(node_forge.jsbn.BigInteger.ZERO), 'ZERO multiplied by a should be ZERO');

        // Also verify ZERO multiplied by ZERO yields ZERO
        let result2 = node_forge.jsbn.BigInteger.ZERO.multiply(node_forge.jsbn.BigInteger.ZERO);
        assert(result2.equals(node_forge.jsbn.BigInteger.ZERO), 'ZERO multiplied by ZERO should be ZERO');

        done();
    });
});