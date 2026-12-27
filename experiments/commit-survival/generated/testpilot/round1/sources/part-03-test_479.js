let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.chunkSize', function(done) {
        // Grab the ZERO BigInteger instance
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // Helper to compute the expected value using the same formula as bnpChunkSize
        function expectedChunkSize(r) {
            // this.DB is a property of the BigInteger prototype (same for all instances)
            const DB = zero.DB;
            return Math.floor(Math.LN2 * DB / Math.log(r));
        }

        // Test a few representative radices
        const radices = [2, 10, 256];
        radices.forEach(r => {
            const actual = zero.chunkSize(r);
            const expected = expectedChunkSize(r);
            assert.strictEqual(
                actual,
                expected,
                `chunkSize(${r}) should be ${expected} but got ${actual}`
            );
        });

        done();
    });
});