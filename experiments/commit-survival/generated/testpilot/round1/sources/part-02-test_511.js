let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.dMultiply', function(done) {
        // Clone the constant ZERO so we don't mutate the shared instance
        const zeroClone = node_forge.jsbn.BigInteger.ZERO.clone();

        // dMultiply with a positive digit
        zeroClone.dMultiply(5);
        assert.strictEqual(zeroClone.toString(), '0', 'ZERO multiplied by 5 should still be 0');

        // dMultiply with zero
        zeroClone.dMultiply(0);
        assert.strictEqual(zeroClone.toString(), '0', 'ZERO multiplied by 0 should still be 0');

        // dMultiply with a large digit
        zeroClone.dMultiply(12345);
        assert.strictEqual(zeroClone.toString(), '0', 'ZERO multiplied by a large digit should still be 0');

        done();
    });
});