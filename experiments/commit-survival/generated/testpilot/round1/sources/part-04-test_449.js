let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[29].update', function(done) {
        // Grab the 30th entropy pool (index 29)
        const pool = node_forge.random.pools[29];
        // The pool should exist
        assert(pool, 'Expected pool at index 29 to exist');

        // Capture a snapshot of any internal seed if present (may be undefined in some versions)
        const beforeSeed = pool.seed ? pool.seed.slice() : null;

        // Call update with a UTF‑8 string
        const ret1 = pool.update('test message', 'utf8');
        // Call update with a Buffer (binary encoding)
        const ret2 = pool.update(Buffer.from('binary data'), 'binary');

        // The update method does not return a value (i.e., returns undefined)
        assert.strictEqual(ret1, undefined, 'update should return undefined for string input');
        assert.strictEqual(ret2, undefined, 'update should return undefined for Buffer input');

        // If the pool maintains a mutable seed, it should have changed after the updates
        if (beforeSeed && pool.seed) {
            assert.notDeepStrictEqual(pool.seed, beforeSeed, 'Pool seed should change after update');
        }

        done();
    });
});