let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.jsbn.BigInteger.ZERO.chunkSize', function(done) {
        const zero = node_forge.jsbn.BigInteger.ZERO;

        // chunkSize is defined for radices >= 2. For radix 1 the result is Infinity,
        // which is not meaningful for our use‑case, so we skip it.
        [2, 8, 16, 32, 64, 128].forEach(r => {
            const size = zero.chunkSize(r);
            assert.strictEqual(size, 0, `ZERO.chunkSize(${r}) should be 0`);
        });

        done();
    });
});