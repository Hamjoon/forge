let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[5].digest', function(done) {
        // Ensure the pool at index 5 exists
        const pool = node_forge.random.pools[5];
        assert(pool, 'Expected random pool at index 5 to exist');

        // Call the digest method
        const digest = pool.digest();

        // Verify the result is a non‑empty string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert(digest.length > 0, 'Digest string should not be empty');

        // Optionally, call it again to ensure it still works and returns a string
        const secondDigest = pool.digest();
        assert.strictEqual(typeof secondDigest, 'string', 'Second digest should also be a string');

        done();
    });
});