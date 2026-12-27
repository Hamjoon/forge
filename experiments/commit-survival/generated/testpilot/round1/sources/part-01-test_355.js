let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[11].start', function(done) {
        // Grab the 12th entropy pool (index 11)
        const pool = node_forge.random.pools[11];
        // Verify the pool object exists
        assert.ok(pool, 'Expected pool at index 11 to exist');

        // If the pool tracks a running flag, reset it for a clean start
        if (typeof pool.running !== 'undefined') {
            pool.running = false;
        }

        // Call start() – it should not throw and should return a hash object
        const returnValue = pool.start();

        // The start method returns a hash object (e.g., SHA‑256) – verify its shape
        assert.ok(returnValue && typeof returnValue === 'object',
            'start() should return a hash object');
        // The returned object should have the typical hash API methods
        assert.strictEqual(typeof returnValue.start, 'function',
            'Returned hash object should have a start() method');
        assert.strictEqual(typeof returnValue.update, 'function',
            'Returned hash object should have an update() method');
        assert.strictEqual(typeof returnValue.digest, 'function',
            'Returned hash object should have a digest() method');

        // After start, if the pool exposes a running flag, it should be true
        if (typeof pool.running !== 'undefined') {
            assert.strictEqual(pool.running, true,
                'Pool should be marked as running after start');
        }

        done();
    });
});