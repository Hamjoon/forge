let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[16].start', function(done) {
        // Verify the pool exists and has a start method
        const pool = node_forge.random.pools[16];
        assert(pool, 'Pool 16 should exist');
        assert.equal(typeof pool.start, 'function', 'Pool start should be a function');

        // Call start and ensure it does not throw and returns undefined
        let result;
        try {
            result = pool.start();
        } catch (e) {
            assert.fail('Calling start threw an error: ' + e);
        }
        assert.strictEqual(result, undefined, 'start should return undefined');

        // If the pool tracks a started flag, verify it is set
        if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
            assert.strictEqual(pool.started, true, 'Pool should be marked as started');
        }

        done();
    });
});