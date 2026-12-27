let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[22].start', function(done) {
        // Verify that the pool at index 22 exists
        const pool = node_forge.random.pools[22];
        assert(pool, 'Expected random pool at index 22 to exist');

        // The start method should not throw an exception
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start() on the pool should not throw');

        // After starting the pool, we should be able to generate random bytes
        const randomBytes = node_forge.random.getBytesSync(16);
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be returned as a string');
        assert.strictEqual(randomBytes.length, 16, 'Should generate exactly 16 random bytes');

        done();
    });
});