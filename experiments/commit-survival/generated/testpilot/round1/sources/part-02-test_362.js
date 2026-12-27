let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[11].update', function(done) {
        // Grab the 12th entropy pool (index 11)
        const pool = node_forge.random.pools[11];

        // Record the current entropy length (default to 0 if undefined)
        const before = typeof pool.entropyLength === 'number' ? pool.entropyLength : 0;

        // Message to feed into the pool and its encoding
        const msg = 'hello world';
        const encoding = 'utf8';

        // Expected increase in entropy length (bytes added)
        const expectedIncrease = Buffer.byteLength(msg, encoding);

        // Perform the update
        pool.update(msg, encoding);

        // Verify that the pool's entropy length grew by the expected amount
        const after = pool.entropyLength;
        assert.strictEqual(after, before + expectedIncrease);

        done();
    });
});