let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[18].digest', function(done) {
        // Verify the pool exists
        const pool = node_forge.random.pools[18];
        assert.ok(pool, 'Pool 18 should exist');

        // Call the digest method
        const digest = pool.digest();

        // The digest should be a binary string
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');

        // MD5 (the algorithm used internally) produces 16 bytes
        assert.strictEqual(digest.length, 16, 'Digest length should be 16 bytes');

        done();
    });
});