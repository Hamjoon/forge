let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[0].update', function(done) {
        // Grab the first entropy pool
        const pool = node_forge.random.pools[0];

        // Record the entropy before the update (default to 0 if undefined)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform an update with a known string and explicit encoding
        pool.update('hello world', 'utf8');

        // Record the entropy after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // The pool's entropy count should have increased
        assert(after > before, 'entropy should increase after update');

        // The update method should return the pool itself (chainable)
        const ret = pool.update('abc', 'utf8');
        assert.strictEqual(ret, pool, 'update should return the pool instance');

        done();
    });
});