let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[0].update', function(done) {
        // Grab the first entropy pool
        const pool = node_forge.random.pools[0];

        // Record entropy before the update (if the property exists)
        const before = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // Perform an update with a known string and explicit encoding
        pool.update('hello world', 'utf8');

        // Record entropy after the update
        const after = typeof pool.entropy === 'number' ? pool.entropy : 0;

        // The entropy count should have increased
        assert(after > before, 'entropy should increase after update');

        // The update method should not return a value (i.e., undefined)
        const result = pool.update('more entropy', 'utf8');
        assert.strictEqual(result, undefined, 'update should return undefined');

        done();
    });
});