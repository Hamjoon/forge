let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.add', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;

        // Create a non‑zero big integer
        const a = new BigInteger('123456789012345678901234567890');
        // Add zero to it
        const result = BigInteger.ZERO.add(a);

        // The result should have the same numeric value as the original
        assert.strictEqual(result.toString(), a.toString());
        // It should be a new instance, not the same object
        assert.notStrictEqual(result, a);

        // Adding zero to zero should still be zero
        const zeroResult = BigInteger.ZERO.add(BigInteger.ZERO);
        assert.strictEqual(zeroResult.toString(), '0');

        done();
    });
});