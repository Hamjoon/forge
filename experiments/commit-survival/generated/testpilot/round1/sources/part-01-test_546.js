let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.modInverse', function(done) {
        // Use a modulus greater than 1 – zero has no modular inverse in this case.
        const m = new node_forge.jsbn.BigInteger('7');
        // The operation should throw an error because the inverse does not exist.
        assert.throws(() => {
            node_forge.jsbn.BigInteger.ZERO.modInverse(m);
        }, /inverse does not exist|ZeroDivisionError|Error/);
        done();
    });
});