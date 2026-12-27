let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[25].digest', function(done) {
        // Grab the 26th entropy pool (index 25)
        const pool = node_forge.random.pools[25];
        // Verify the pool object exists
        assert(pool, 'Expected pool at index 25 to exist');

        // Call the digest method – it should return a binary string
        const digest = pool.digest();

        // The digest should be a string (binary data) of length 16 bytes (MD5 output)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.strictEqual(digest.length, 16, 'Digest should be 16 bytes long');

        // Ensure the digest is not an empty string
        assert.notStrictEqual(digest, '', 'Digest should not be empty');

        done();
    });
});