let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[1].start', function(done) {
        // Grab the second entropy pool
        const pool = node_forge.random.pools[1];

        // If the pool tracks a started flag, it should be false before we start it
        if (typeof pool.started !== 'undefined') {
            assert.strictEqual(pool.started, false, 'Pool should not be started initially');
        }

        // Start the pool
        pool.start();

        // After starting, the flag (if present) should be true
        if (typeof pool.started !== 'undefined') {
            assert.strictEqual(pool.started, true, 'Pool should be marked as started');
        }

        // Generate some random bytes to ensure the pool is functional
        const randomBytes = node_forge.random.getBytesSync(16);
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');
        assert.strictEqual(randomBytes.length, 16, 'Should generate 16 random bytes');

        done();
    });
});