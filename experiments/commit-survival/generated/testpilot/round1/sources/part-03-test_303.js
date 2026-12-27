let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[3].digest', function(done) {
        // Ensure the pool exists
        const pool = node_forge.random.pools[3];
        assert(pool, 'Expected random pool at index 3 to exist');

        // Call digest() and verify the result
        const digest = pool.digest();
        assert(digest, 'digest() should return a value');

        // The digest should expose a getBytes() method (as per forge MessageDigest API)
        assert.strictEqual(typeof digest.getBytes, 'function', 'digest should have a getBytes() method');

        // Retrieve the raw bytes and perform basic sanity checks
        const bytes = digest.getBytes();
        assert.strictEqual(typeof bytes, 'string', 'getBytes() should return a string');
        assert(bytes.length > 0, 'Digest output should not be empty');

        done();
    });
});