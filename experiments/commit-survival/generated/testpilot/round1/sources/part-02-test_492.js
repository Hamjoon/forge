let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.fromInt', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const bi = BigInteger.ZERO; // use the static ZERO instance

        // Positive integer
        bi.fromInt(12345);
        assert.strictEqual(bi.t, 1, 't should be 1 for positive numbers');
        assert.strictEqual(bi.s, 0, 's should be 0 for positive numbers');
        assert.strictEqual(bi.data[0], 12345, 'data[0] should hold the positive value');

        // Zero
        bi.fromInt(0);
        assert.strictEqual(bi.t, 0, 't should be 0 for zero');
        // s may be 0 or -1 depending on previous sign, but t===0 indicates zero value

        // Negative integer less than -1
        bi.fromInt(-2);
        assert.strictEqual(bi.t, 1, 't should be 1 for negative numbers (except -1)');
        assert.strictEqual(bi.s, -1, 's should be -1 for negative numbers');
        // Expected data[0] is x + DV where DV is the internal digit base
        const expectedData0 = -2 + bi.DV;
        assert.strictEqual(bi.data[0], expectedData0, 'data[0] should be x + DV for x < -1');

        done();
    });
});