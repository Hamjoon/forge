let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.intValue', function(done) {
        // ZERO should return 0
        const zero = node_forge.jsbn.BigInteger.ZERO;
        assert.strictEqual(zero.intValue(), 0, 'ZERO.intValue() should be 0');

        // Additional sanity checks (still within the same it block)
        const five = new node_forge.jsbn.BigInteger('5');
        assert.strictEqual(five.intValue(), 5, '5.intValue() should be 5');

        const negThree = new node_forge.jsbn.BigInteger('-3');
        assert.strictEqual(negThree.intValue(), -3, '-3.intValue() should be -3');

        done();
    });
});