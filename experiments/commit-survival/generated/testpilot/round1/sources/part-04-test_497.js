let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.toString', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        // Test a variety of bases, including those with special handling in bnToString
        const bases = [2, 4, 8, 16, 32, 10, 36];
        bases.forEach(b => {
            const result = ZERO.toString(b);
            assert.strictEqual(result, "0", `ZERO.toString(${b}) should return "0"`);
        });
        done();
    });
});