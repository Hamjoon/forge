let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.copyTo', function(done) {
        // Create a fresh BigInteger instance to receive the copy
        const r = new node_forge.jsbn.BigInteger();

        // Perform the copy from the ZERO constant
        node_forge.jsbn.BigInteger.ZERO.copyTo(r);

        // The copied value should be equal to ZERO
        assert(r.equals(node_forge.jsbn.BigInteger.ZERO), 'Result should equal ZERO');

        // Internal fields should match the source (ZERO)
        const zero = node_forge.jsbn.BigInteger.ZERO;
        assert.strictEqual(r.t, zero.t, 't (used length) should match');
        assert.strictEqual(r.s, zero.s, 's (sign) should match');

        // The data array up to t should be identical
        // (If t is 0 the arrays are effectively empty)
        const rDataSlice = r.data.slice(0, r.t);
        const zeroDataSlice = zero.data.slice(0, zero.t);
        assert.deepStrictEqual(rDataSlice, zeroDataSlice, 'data arrays should match up to t');

        done();
    });
});