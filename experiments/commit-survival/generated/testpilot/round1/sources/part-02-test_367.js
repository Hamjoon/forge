let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node_forge.random.pools[11].update', function(done) {
        // Grab the 12th entropy pool (index 11)
        const pool = node_forge.random.pools[11];

        // Helper to get the current entropy size (bytes)
        const getEntropySize = (p) => {
            // Prefer the official entropyLength property if it exists
            if (typeof p.entropyLength === 'number') {
                return p.entropyLength;
            }
            // Fallback: calculate the length of the raw entropy string (binary)
            if (typeof p.entropy === 'string') {
                // `p.entropy` is a binary string, so count its bytes directly
                return Buffer.byteLength(p.entropy, 'binary');
            }
            // If nothing is available, assume 0
            return 0;
        };

        // Record the current entropy length (default to 0 if undefined)
        const before = getEntropySize(pool);

        // Message to feed into the pool and its encoding
        const msg = 'hello world';
        const encoding = 'utf8';

        // Expected increase in entropy length (bytes added)
        const expectedIncrease = Buffer.byteLength(msg, encoding);

        // Perform the update
        pool.update(msg, encoding);

        // Verify that the pool's entropy length grew by the expected amount
        const after = getEntropySize(pool);
        assert.strictEqual(after, before + expectedIncrease);

        done();
    });
});