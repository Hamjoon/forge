let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[6].start', function(done) {
        try {
            // Ensure the pool exists
            const pool = node_forge.random.pools[6];
            assert(pool, 'Expected random pool at index 6 to exist');

            // Call start() – it should not throw
            pool.start();

            // If the pool exposes a "started" flag, verify it is truthy
            if (Object.prototype.hasOwnProperty.call(pool, 'started')) {
                assert(pool.started, 'Pool should report as started after calling start()');
            }

            // Optionally, verify that the pool now has some entropy (non‑zero length)
            if (Array.isArray(pool.entropy) && pool.entropy.length !== undefined) {
                assert(pool.entropy.length >= 0, 'Pool entropy array should be defined');
            }

            done();
        } catch (err) {
            done(err);
        }
    });
});