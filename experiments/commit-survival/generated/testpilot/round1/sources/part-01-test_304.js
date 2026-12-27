let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.random.pools[0].update', function (done) {
        // Grab the first entropy pool
        const pool = node_forge.random.pools[0];

        // Ensure the pool has an entropy property (it may be undefined initially)
        // After an update it should be a number (even if it stays 0)
        pool.update('hello world', 'utf8');

        // Verify that the pool now reports a numeric entropy value
        const after = pool.entropy;
        assert.strictEqual(typeof after, 'number', 'entropy should be a number after update');

        // The update method should return the pool itself (chainable)
        const ret = pool.update('abc', 'utf8');
        assert.strictEqual(ret, pool, 'update should return the pool instance');

        done();
    });
});