let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[18].update', function(done) {
        // Grab the entropy pool at index 18
        const pool = node_forge.random.pools[18];
        assert(pool, 'Pool 18 should exist');

        // Record the initial entropy estimate (if present)
        const initialEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        const initialBits    = typeof pool.bits    === 'number' ? pool.bits    : 0;

        // Update the pool with a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Verify that the entropy estimate (or at least the bit count) increased
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        const afterBits    = typeof pool.bits    === 'number' ? pool.bits    : 0;

        // Some versions of node‑forge only update the bit counter, not the
        // entropy field, so we accept either increase.
        const entropyIncreased = afterEntropy > initialEntropy;
        const bitsIncreased    = afterBits    > initialBits;

        assert(
            entropyIncreased || bitsIncreased,
            `Entropy/bit count should increase after UTF‑8 update (before entropy: ${initialEntropy}, after: ${afterEntropy}; before bits: ${initialBits}, after: ${afterBits})`
        );

        // Update the pool with raw binary data
        const beforeRawEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        const beforeRawBits    = typeof pool.bits    === 'number' ? pool.bits    : 0;

        pool.update('\x00\xff', 'raw');

        // Verify that the entropy estimate (or bit count) increased again
        const afterRawEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        const afterRawBits    = typeof pool.bits    === 'number' ? pool.bits    : 0;

        const rawEntropyIncreased = afterRawEntropy > beforeRawEntropy;
        const rawBitsIncreased    = afterRawBits    > beforeRawBits;

        assert(
            rawEntropyIncreased || rawBitsIncreased,
            `Entropy/bit count should increase after raw update (before entropy: ${beforeRawEntropy}, after: ${afterRawEntropy}; before bits: ${beforeRawBits}, after: ${afterRawBits})`
        );

        done();
    });
});