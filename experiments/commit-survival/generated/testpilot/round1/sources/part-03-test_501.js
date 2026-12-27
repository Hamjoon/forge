let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.setBit', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Ensure ZERO is indeed zero
        assert.strictEqual(ZERO.toString(), '0');

        // Set the 0th bit (should become 1)
        const one = ZERO.setB    })
})