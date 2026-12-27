let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[30].update', function(done) {
        // Grab the pool at index 30
        const pool = node_forge.random.pools[30];
        // Verify the pool exists
        assert.ok(pool, 'Pool at index 30 should exist');

        // Record the initial internal seed (if any)
        const initialSeed = pool.seed || '';

        // Update the pool with a known string using explicit UTF‑8 encoding
        pool.update('hello world', 'utf8');

        // Record the seed after the update
        const afterFirstUpdate = pool.seed || '';

        // The seed should have changed (different value or longer)
        assert.notStrictEqual(afterFirstUpdate, initialSeed, 'Seed should change after first update');

        // Perform a second update without specifying an encoding (defaults to UTF‑8)
        const beforeSecondUpdate = pool.seed || '';
        pool.update('another test');
        const afterSecondUpdate = pool.seed || '';

        // The seed should change again
        assert.notStrictEqual(afterSecondUpdate, beforeSecondUpdate, 'Seed should change after second update');

        done();
    });
});