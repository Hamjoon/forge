let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[12].start', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[12];
        assert(pool, 'Pool 12 should exist');

        // Call start() and verify it does not throw
        assert.doesNotThrow(() => {
            const result = pool.start();
            // start() should return undefined
            assert.strictEqual(result, undefined);
        }, 'Calling start() should not throw');

        // After start, the internal _started flag should be true
        // (implementation detail of node-forge)
        assert.strictEqual(pool._started, true, 'Pool should be marked as started');

        done();
    });
});