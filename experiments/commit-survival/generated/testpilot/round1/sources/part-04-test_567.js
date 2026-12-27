let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.clearBit', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // Clearing any bit on ZERO should still yield ZERO
        const cleared0 = zero.clearB    })
})