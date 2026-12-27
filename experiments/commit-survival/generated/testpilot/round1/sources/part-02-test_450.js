let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[28].digest', function(done) {
        // Verify that the random pools array exists
        const pools = node_forge.random.pools;
        assert.ok(Array.isArray(pools), 'node_forge.random.pools should be an array');

        // If the pool at index 28 does not exist, skip the test (some builds may have fewer pools)
        if (!pools[28]) {
            this.skip();
            return done();
        }

        // Call the digest method
        const digest = pools[28].digest();

        // The digest should be a non‑empty string (binary data represented as a string)
        assert.strictEqual(typeof digest, 'string', 'digest should be a string');
        assert.ok(digest.length > 0, 'digest should not be empty');

        // Optionally, ensure the digest is consistent in type across calls
        const secondDigest = pools[28].digest();
        assert.strictEqual(typeof secondDigest, 'string', 'second digest should also be a string');

        done();
    });
});