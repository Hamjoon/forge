let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[16].start', function(done) {
        try {
            // Grab the 16‑byte entropy pool
            const pool = node_forge.random.pools[16];

            // Ensure the pool has a start method
            assert.strictEqual(typeof pool.start, 'function');

            // Start the pool – this should not throw
            pool.start();

            // After starting, we should be able to pull random bytes
            const randomBytes = node_forge.random.getBytesSync(16);
            assert.strictEqual(typeof randomBytes, 'string');
            assert.strictEqual(randomBytes.length, 16);

            // Some implementations expose a `started` flag; verify it if present
            if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
                assert.ok(pool.started, 'Pool should report as started');
            }

            done();
        } catch (err) {
            done(err);
        }
    });
});