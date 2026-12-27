let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[1].digest', function(done) {
        // Obtain the digest from the second entropy pool
        const digest = node_forge.random.pools[1].digest();

        // The digest should be a string (binary) and have a length of 16 bytes (MD5 output)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Ensure that calling digest again without adding new entropy returns the same result
        const digestAgain = node_forge.random.pools[1].digest();
        assert.strictEqual(digest, digestAgain, 'Digest should be deterministic without new entropy');

        done();
    });
});