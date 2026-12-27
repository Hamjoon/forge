let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[3].update', function(done) {
        // Grab the fourth entropy pool (index 3)
        const pool = node_forge.random.pools[3];

        // Helper to obtain the current byte length of the pool
        const getLength = () => {
            if (typeof pool.length === 'function') {
                return pool.length();
            }
            if (typeof pool.getBytes === 'function') {
                return pool.getBytes().length;
            }
            // Fallback: try to access an internal buffer if present
            if (pool.data && typeof pool.data.length === 'number') {
                return pool.data.length;
            }
            return 0;
        };

        const before = getLength();

        // Update the pool with a known string using UTF-8 encoding
        pool.update('hello world', 'utf8');

        const after = getLength();

        // The pool should have grown after the update
        assert(after > before, 'Pool length should increase after update');

        done();
    });
});