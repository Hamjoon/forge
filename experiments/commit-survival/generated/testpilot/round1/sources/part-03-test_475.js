let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.compareTo', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        const positive = new node_forge.jsbn.BigInteger('5');
        const negative = new node_forge.jsbn.BigInteger('-3');

        // ZERO compared to itself should be equal (0)
        assert.strictEqual(ZERO.compareTo(ZERO), 0, 'ZERO should compare equal to ZERO');

        // ZERO compared to a positive number should be less than (‑1)
        assert.strictEqual(ZERO.compareTo(positive), -1, 'ZERO should be less than a positive integer');

        // ZERO compared to a negative number should be greater than (1)
        assert.strictEqual(ZERO.compareTo(negative), 1, 'ZERO should be greater than a negative integer');

        done();
    });
});