let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.am', function(done) {
        const BigInteger = node_forge.jsbn.BigInteger;
        const ZERO = BigInteger.ZERO;

        // Preserve original ZERO state
        const originalData = ZERO.data.slice();
        const originalT = ZERO.t;

        // ---------- Test 1: simple multiplication without carry ----------
        // Set ZERO to represent the value 5
        ZERO.data = [5];
        ZERO.t = 1;

        // x = 7
        const x1 = new BigInteger('7');
        // w = result holder, initialise with one zero digit
        const w1 = new BigInteger('0');
        w1.data = [0];
        w1.t = 1;

        const carry1 = ZERO.am(0, x1, w1, 0, 0, 1);
        assert.strictEqual(carry1, 0, 'carry should be 0 for 5*7');
        assert.strictEqual(w1.data[0], 35, '5*7 should store 35 in w.data[0]');

        // ---------- Test 2: multiplication that generates a carry ----------
        // Set ZERO to the maximum single digit (0x3ffffff)
        ZERO.data = [0x3ffffff];
        ZERO.t = 1;

        // x = 2
        const x2 = new BigInteger('2');
        // w = result holder, initialise with one zero digit
        const w2 = new BigInteger('0');
        w2.data = [0];
        w2.t = 1;

        const carry2 = ZERO.am(0, x2, w2, 0, 0, 1);
        // Expected: v = 2 * 0x3ffffff = 0x7fffffe
        // carry = floor(v / 0x4000000) = 1
        // w.data[0] = v & 0x3ffffff = 0x3fffffe
        assert.strictEqual(carry2, 1, 'carry should be 1 for maxDigit*2');
        assert.strictEqual(w2.data[0], 0x3fffffe, 'result digit should be 0x3fffffe');

        // Restore original ZERO state
        ZERO.data = originalData;
        ZERO.t = originalT;

        done();
    });
});