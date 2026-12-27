let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.subtract', function(done) {
        // Create a BigInteger representing 123
        let a = new node_forge.jsbn.BigInteger('123');
        // Perform the subtraction: 0 - 123
        let result = node_forge.jsbn.BigInteger.ZERO.subtract(a);
        // Expected result is -123
        let expected = new node_forge.jsbn.BigInteger('-123');
        // Verify that the result matches the expected value
        assert.strictEqual(result.compareTo(expected), 0, 'ZERO.subtract(123) should equal -123');
        // Ensure that ZERO itself has not been mutated
        assert.strictEqual(node_forge.jsbn.BigInteger.ZERO.compareTo(new node_forge.jsbn.BigInteger('0')), 0, 'ZERO should remain unchanged');
        done();
    });
});