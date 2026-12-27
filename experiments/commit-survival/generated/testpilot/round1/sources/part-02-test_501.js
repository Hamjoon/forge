let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.isEven', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        // Verify that the method exists
        assert.strictEqual(typeof zero.isEven, 'function');
        // ZERO should be considered even
        assert.strictEqual(zero.isEven(), true);
        done();
    });
});