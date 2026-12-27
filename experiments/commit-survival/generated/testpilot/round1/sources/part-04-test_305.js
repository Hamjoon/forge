let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[0].start', function(done) {
        // Grab the first entropy pool
        const pool = node_forge.random.pools[0];

        // Start the pool – this should not throw
        pool.start();

        // After starting, we should be able to synchronously obtain random bytes
        const randomBytes = node_forge.random.getBytesSync(16);

        // Verify that we received a string of the expected length
        assert.strictEqual(typeof randomBytes, 'string');
        assert.strictEqual(randomBytes.length, 16);

        // Optionally, check that the pool reports it has been started (if the flag exists)
        if ('started' in pool) {
            assert.strictEqual(pool.started, true);
        }

        done();
    });
});