let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[21].digest', function(done) {
        // Verify that the pool at index 21 exists
        const pool = node_forge.random.pools[21];
        assert(pool, 'Expected pool at index 21 to exist');

        // Call digest and verify the result is a non‑empty string
        const digest = pool.digest();
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert(digest.length > 0, 'Digest should not be empty');

        // Call digest a second time to ensure consistent return type/size
        const digest2 = pool.digest();
        assert.strictEqual(typeof digest2, 'string', 'Second digest should be a string');
        assert(digest2.length > 0, 'Second digest should not be empty');

        done();
    });
});