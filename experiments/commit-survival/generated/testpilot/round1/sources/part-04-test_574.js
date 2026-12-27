let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.clearBit', function(done) {
        // Grab the ZERO constant
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Clear a bit that is definitely 0 (e.g., bit 0)
        const clearedZero = ZERO.clearB    })
})