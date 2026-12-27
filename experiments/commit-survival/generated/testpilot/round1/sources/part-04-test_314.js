let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[2].digest', function(done) {
        // Verify that the third entropy pool exists
        const pool = node_forge.random.pools[2];
        assert(pool, 'Expected random.pools[2] to be defined');

        // Call the digest method
        const digest = pool.digest();

        // The digest should be a non‑empty string (binary data)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert(digest.length > 0, 'Digest should not be empty');

        done();
    });
});