let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.jsbn.BigInteger.ZERO.fromNumber', function(done) {
        // deterministic RNG that fills the buffer with 0xFF
        const deterministicRng = {
            nextBytes: function(bytes) {
                for (let i = 0; i < bytes.length; ++i) {
                    bytes[i] = 0xFF;
                }
            }
        };

        // Use the ZERO constant and invoke fromNumber with 8 bits.
        const bi = node_forge.jsbn.BigInteger.ZERO;
        bi.fromNumber(8, deterministicRng, 0);

        // With all bits set to 1, an 8‑bit number should be 255.
        assert.strictEqual(bi.toString(10), '255');
        done();
    });
});