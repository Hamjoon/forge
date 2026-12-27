let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[13].update', function(done) {
        // Get the specific entropy pool
        const pool = node_forge.random.pools[13];
        // Verify the pool object exists
        assert(pool, 'Pool 13 should exist');

        // Record the entropy count before the update (if the property exists)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform an update with a UTF‑8 string
        pool.update('hello world', 'utf8');

        // Record the entropy count after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // The entropy count should have increased
        assert(after > before, `Entropy should increase after update (before=${before}, after=${after})`);

        // Additional sanity check: update with raw binary data should not throw
        pool.update('\x00\x01\x02', 'raw');

        done();
    });
});