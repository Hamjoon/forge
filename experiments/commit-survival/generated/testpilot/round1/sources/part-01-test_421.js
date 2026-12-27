let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[24].update', function(done) {
        // Grab the specific entropy pool
        const pool = node_forge.random.pools[24];

        // Record the initial amount of seed data (if any)
        const initialSeedLength = Array.isArray(pool.seed) ? pool.seed.length : 0;

        // Feed known data into the pool
        pool.update('test-message', 'utf8');

        // Record the new amount of seed data
        const newSeedLength = Array.isArray(pool.seed) ? pool.seed.length : 0;

        // The pool should have accumulated more entropy after the update
        assert(
            newSeedLength > initialSeedLength,
            `Expected seed length to increase after update (was ${initialSeedLength}, now ${newSeedLength})`
        );

        done();
    });
});