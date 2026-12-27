let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.toRadix', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;
        const bases = [2, 8, 10, 16, 36];
        bases.forEach(b => {
            const result = zero.toRadix(b);
            assert.strictEqual(result, '0', `ZERO.toRadix(${b}) should be "0"`);
        });
        done();
    });
});