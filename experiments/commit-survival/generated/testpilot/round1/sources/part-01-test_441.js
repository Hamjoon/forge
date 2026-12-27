let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[27].start', function(done) {
        // Verify the pool exists
        const pool = node_forge.random.pools[27];
        assert(pool, 'Pool 27 should exist');

        // Starting the pool should not throw an error
        assert.doesNotThrow(() => {
            pool.start();
        }, 'Calling start on pool 27 should not throw');

        // After starting, we should still be able to generate random bytes
        const randomBytes = node_forge.random.getBytesSync(4);
        assert.strictEqual(typeof randomBytes, 'string', 'Random bytes should be a string');
        assert.strictEqual(randomBytes.length, 4, 'Should generate exactly 4 bytes');

        done();
    });
});