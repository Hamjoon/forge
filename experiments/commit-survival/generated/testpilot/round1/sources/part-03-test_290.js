let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[2].update', function(done) {
        const pool = node_forge.random.pools[2];

        // Preserve original state so the test is self‑contained
        const originalEntropy = pool.entropy;
        const originalSeedLength = pool.seed.length;

        const msg = 'hello world';
        const msgByteLength = Buffer.byteLength(msg, 'utf8');

        // Call the method under test
        pool.update(msg, 'utf8');

        // Verify that entropy increased by the number of bytes added
        assert.strictEqual(pool.entropy, originalEntropy + msgByteLength);

        // Verify that the seed array grew by the same amount
        assert.strictEqual(pool.seed.length, originalSeedLength + msgByteLength);

        // Restore original state to avoid side effects for other tests
        pool.entropy = originalEntropy;
        pool.seed.splice(originalSeedLength);

        done();
    });
});