let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.am', function(done) {
        // Prepare parameters
        const i = 0;                 // index in ZERO (irrelevant for n = 0)
        const x = 12345;             // multiplier (won't be used because n = 0)
        const w = [5, 6, 7];         // destination array that should stay unchanged
        const j = 0;                 // start index in w
        const c0 = 0;                // initial carry
        const c1 = 7;                // another initial carry to test propagation

        // Call am with n = 0 – it should perform no work and simply return the carry.
        const ret0 = node_forge.jsbn.BigInteger.ZERO.am(i, x, w, j, c0, 0);
        const ret1 = node_forge.jsbn.BigInteger.ZERO.am(i, x, w, j, c1, 0);

        // Verify that the return value is the unchanged carry.
        assert.strictEqual(ret0, c0, 'Carry should be unchanged when n = 0');
        assert.strictEqual(ret1, c1, 'Carry should be unchanged when n = 0');

        // Verify that the destination array w has not been modified.
        assert.deepStrictEqual(w, [5, 6, 7], 'Destination array should remain unchanged');

        done();
    });
});