let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.drShiftTo', function(done) {
        // Shortcut to the BigInteger class
        const BigInteger = node_forge.jsbn.BigInteger;

        // 1. Verify that drShiftTo on ZERO produces ZERO regardless of shift amount
        const r1 = new BigInteger("123456789"); // start with a non‑zero value
        BigInteger.ZERO.drShiftTo(5, r1); // shift ZERO into r1
        // r1 should now be equal to ZERO
        assert.strictEqual(r1.compareTo(BigInteger.ZERO), 0, "ZERO.drShiftTo should result in ZERO");
        // internal word count (t) should be 0
        assert.strictEqual(r1.t, 0, "ZERO.drShiftTo should set t to 0");
        // sign should match ZERO's sign (which is 0)
        assert.strictEqual(r1.s, BigInteger.ZERO.s, "ZERO.drShiftTo should preserve sign");

        // 2. Verify that drShiftTo with n = 0 copies the source correctly
        const src = new BigInteger("98765432109876543210"); // a large number
        const r2 = new BigInteger(); // empty destination
        src.drShiftTo(0, r2); // shift by 0 words
        // r2 should be equal to src
        assert.strictEqual(r2.compareTo(src), 0, "drShiftTo with n=0 should copy the source");
        // internal word count should be unchanged
        assert.strictEqual(r2.t, src.t, "drShiftTo with n=0 should preserve t");
        // sign should be unchanged
        assert.strictEqual(r2.s, src.s, "drShiftTo with n=0 should preserve sign");

        // 3. Verify a simple right‑shift by one word
        // Create a number that fits in two words (base = 2^26)
        // We'll construct it manually to know the expected result.
        const base = 0x4000000; // 2^26
        const low = 0x123456;   // lower word
        const high = 0x1;       // higher word
        const combined = new BigInteger();
        combined.t = 2;
        combined.s = 0;
        combined.data = [low, high]; // little‑endian word array

        const r3 = new BigInteger();
        combined.drShiftTo(1, r3); // shift right by one word

        // After shifting, r3 should contain only the high word as its low word
        assert.strictEqual(r3.t, 1, "After shifting by 1, t should be 1");
        assert.strictEqual(r3.data[0], high, "After shifting by 1, low word should be the original high word");
        assert.strictEqual(r3.s, combined.s, "Sign should be preserved after shift");

        done();
    });
});