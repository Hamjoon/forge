let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[18].start', function(done) {
        // Ensure the pool at index 18 exists
        const pool = node_forge.random.pools[18];
        assert(pool, 'Pool 18 should exist');

        // Calling start() should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start on the pool should not throw');

        // After starting the pool, the PRNG should be usable
        const randomBytes = node_forge.random.getBytesSync(16);
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');
        assert.strictEqual(randomBytes.length, 16, 'Should generate 16 random bytes');

        done();
    });
});