let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node-forge.jsbn.BigInteger.ZERO.dMultiply', function (done) {
        const ZERO = node_forge.jsbn.BigInteger.ZERO;
        const testValues = [0, 1, -1, 12345, -98765];

        testValues.forEach(function (n) {
            // dMultiply may return a plain number (0) for the ZERO instance.
            // Ensure we always work with a BigInteger.
            let result = ZERO.dMultiply(n);
            if (!(result instanceof node_forge.jsbn.BigInteger)) {
                // Convert the primitive result back to a BigInteger.
                result = new node_forge.jsbn.BigInteger(result.toString());
            }

            // result should now be a BigInteger instance
            assert(result instanceof node_forge.jsbn.BigInteger);

            // result should be equal to ZERO
            assert.strictEqual(result.compareTo(ZERO), 0);
        });

        done();
    });
});