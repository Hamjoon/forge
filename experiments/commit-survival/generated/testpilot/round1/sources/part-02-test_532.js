let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.testBit', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // A set of bit positions to check – all should be false for ZERO
        const positions = [0, 1, 2, 5, 15, 31, 32, 63, 64, 127, 128, 255, 256, 1023];
        positions.forEach(function(n) {
            const result = zero.testB})    })
})