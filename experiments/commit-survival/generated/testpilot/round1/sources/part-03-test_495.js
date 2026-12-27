let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.shiftRight', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        // Test a variety of shift amounts; shifting zero should always yield zero.
        const shiftAmounts = [0, 1, 2, 5, 10, 100];
        shiftAmounts.forEach(n => {
            const shifted = ZERO.shiftRight(n);
            // The result should be a BigInteger instance.
            assert(shifted instanceof node_forge.jsbn.BigInteger, `Result is not a BigInteger for shift ${n}`);
            // The shifted value must compare equal to ZERO.
            assert.strictEqual(shifted.compareTo(ZERO), 0, `ZERO.shiftRight(${n}) is not zero`);
        });
        done();
    });
});