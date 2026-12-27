let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[21].start', function(done) {
        // Grab the 22nd entropy pool (index 21)
        const pool = node_forge.random.pools[21];
        // Verify the pool object exists and has a start method
        assert.ok(pool, 'Pool should exist');
        assert.strictEqual(typeof pool.start, 'function', 'Pool.start should be a function');

        // Call start() and ensure it does not throw
        try {
            pool.start();
        } catch (e) {
            assert.fail('Calling start() threw an error: ' + e);
        }

        // After starting the pool, we should be able to generate random bytes
        // without error. Verify the length of the output.
        const byteCount = 16;
        const randomBytes = node_forge.random.getBytesSync(byteCount);
        assert.strictEqual(randomBytes.length, byteCount, `Should generate ${byteCount} random bytes`);

        // Ensure the returned value is a string (node-forge returns a binary string)
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');

        done();
    });
});