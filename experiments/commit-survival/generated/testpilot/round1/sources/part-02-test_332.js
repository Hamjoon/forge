let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[4].digest', function(done) {
        // Obtain the digest from the 5th entropy pool (index 4)
        const digest = node_forge.random.pools[4].digest();

        // The digest should be a binary string (type string) of 16 bytes (MD5 length)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Ensure the digest is repeatable when the pool state hasn't changed
        const digestAgain = node_forge.random.pools[4].digest();
        assert.strictEqual(digest, digestAgain, 'Digest should be deterministic for unchanged pool');

        done();
    });
});