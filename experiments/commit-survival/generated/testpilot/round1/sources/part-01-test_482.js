let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.dlShiftTo', function(done) {
        // Create a non‑zero BigInteger to exercise the shift logic
        const a = new node_forge.jsbn.BigInteger('123456789'); // arbitrary value
        const shift = 3; // number of digit positions to shift
        const r = new node_forge.jsbn.BigInteger(); // destination

        // Perform the left shift
        a.dlShiftTo(shift, r);

        // Verify that the length (t) and sign (s) are updated correctly
        assert.strictEqual(r.t, a.t + shift, 'result.t should be a.t + shift');
        assert.strictEqual(r.s, a.s, 'result.s should equal a.s');

        // The low `shift` digits must be zero
        for (let i = 0; i < shift; ++i) {
            // jsbn may leave undefined entries; treat them as zero
            const val = (r.data[i] !== undefined) ? r.data[i] : 0;
            assert.strictEqual(val, 0, `r.data[${i}] should be 0`);
        }

        // The remaining digits must be a copy of the original digits
        for (let i = 0; i < a.t; ++i) {
            assert.strictEqual(r.data[i + shift], a.data[i],
                `r.data[${i + shift}] should equal a.data[${i}]`);
        }

        done();
    });
});