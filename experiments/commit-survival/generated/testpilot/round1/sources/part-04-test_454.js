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

        // The update method returns a hash object (not undefined).  Verify that it looks like a hash.
        assert.ok(ret1 && typeof ret1 === 'object' && typeof ret1.update === 'function',
            'update should return a hash object for string input');
        assert.ok(ret2 && typeof ret2 === 'object' && typeof ret2.update === 'function',
            'update should return a hash object for Buffer input');

        // If the pool maintains a mutable seed, it should have changed after the updates
        if (beforeSeed && pool.seed) {
            assert.notDeepStrictEqual(pool.seed, beforeSeed, 'Pool seed should change after update');
        }

        done();
    });
});