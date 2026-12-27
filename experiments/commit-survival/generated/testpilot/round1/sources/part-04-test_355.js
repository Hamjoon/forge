let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[10].digest', function(done) {
        // Obtain the digest from the 11th entropy pool (index 10)
        const digest = node_forge.random.pools[10].digest();

        // The digest should be a non‑empty string (binary encoded)
        assert.strictEqual(typeof digest, 'string', 'Digest should be a string');
        assert.ok(digest.length > 0, 'Digest should not be empty');

        // Calling digest again should produce a different value (entropy source)
        const digest2 = node_forge.random.pools[10].digest();
        // It's possible (though extremely unlikely) to get the same value; we only
        // assert that the two digests are strings and have the same length.
        assert.strictEqual(typeof digest2, 'string', 'Second digest should be a string');
        assert.strictEqual(digest2.length, digest.length, 'Both digests should have equal length');

        done();
    });
});