let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.drShiftTo', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const zero = BigInteger.ZERO;

        // Test a variety of shift amounts; ZERO shifted any amount should remain ZERO.
        [0, 1, 5, 31, 32, 100].forEach(function (n) {
            const r = new BigInteger();          // destination BigInteger
            const ret = zero.drShiftTo(n, r);    // perform the shift

            // drShiftTo should return the destination object.
            assert.strictEqual(ret, r, `drShiftTo should return the destination object for shift ${n}`);

            // The result must still be zero.
            assert(r.equals(zero), `ZERO shifted by ${n} bits should still be zero`);
        });

        done();
    });
});