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

        // Modulo by zero does not throw in node-forge; it returns 0.
        const zeroDivResult = ZERO.modInt(0);
        assert.strictEqual(zeroDivResult, 0, 'ZERO.modInt(0) should be 0');

        done();
    });
});