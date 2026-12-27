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

        // Update the pool with a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Verify that the entropy estimate increased
        const afterEntropy = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterEntropy > initialEntropy, `Entropy should increase after UTF‑8 update (before: ${initialEntropy}, after: ${afterEntropy})`);

        // Update the pool with raw binary data
        const beforeRaw = typeof pool.entropy === 'number' ? pool.entropy : 0;
        pool.update('\x00\xff', 'raw');

        // Verify that the entropy estimate increased again
        const afterRaw = typeof pool.entropy === 'number' ? pool.entropy : 0;
        assert(afterRaw > beforeRaw, `Entropy should increase after raw update (before: ${beforeRaw}, after: ${afterRaw})`);

        done();
    });
});