let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.invDigit', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Verify the method exists
        assert.strictEqual(typeof zero.invDigit, 'function');
        // According to the implementation, invDigit on ZERO should return 0
        const result = zero.invDig    })
})