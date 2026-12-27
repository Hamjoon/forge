let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[24].start', function(done) {
        // Verify the pool exists and has a start method
        const pool = node_forge.random.pools[24];
        assert.ok(pool, 'Pool 24 should exist');
        assert.equal(typeof pool.start, 'function', 'Pool should have a start method');

        // Call start and capture its return value
        const ret = pool.start();

        // The start method typically returns undefined or the pool itself; accept either
        assert.ok(ret === undefined || ret === pool, 'start should return undefined or the pool itself');

        // Ensure calling start again does not throw (idempotent start)
        assert.doesNotThrow(() => pool.start(), 'Calling start again should not throw');

        done();
    });
});