let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.modInt', function(done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;

        // ZERO mod any positive integer should be 0
        const divisors = [1, 2, 3, 5, 10, 12345];
        divisors.forEach(d => {
            const result = ZERO.modInt(d);
            assert.strictEqual(result, 0, `ZERO.modInt(${d}) should be 0`);
        });

        // Modulo by zero should throw an error (division by zero)
        assert.throws(() => ZERO.modInt(0), /division by zero|zero divisor/);

        done();
    });
});