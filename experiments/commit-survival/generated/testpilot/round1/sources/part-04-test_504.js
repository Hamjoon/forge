let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.changeBit', function(done) {
        // Grab the ZERO constant
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // Ensure ZERO is really zero
        assert.strictEqual(ZERO.toString(10), '0');

        // 1. Set bit 0 (should become 1)
        const setBit0 = ZERO.changeB    })
})