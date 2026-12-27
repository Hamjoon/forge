let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.flipBit', function(done) {
        // Clone ZERO so we don't mutate the shared constant
        const zeroClone = node_forge.jsbn.BigInteger.ZERO.clone();

        // Flip the 5th bit (zero‑based). Expected value: 2^5 = 32
        const flipped = zeroClone.flipB    })
})