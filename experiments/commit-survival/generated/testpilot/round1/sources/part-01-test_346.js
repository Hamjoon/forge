let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[9].digest', function(done) {
        // Obtain the digest from pool index 9
        const digest1 = node_forge.random.pools[9].digest();
        const digest2 = node_forge.random.pools[9].digest();

        // The digest should be a hex string of length 32 (MD5 output)
        assert.strictEqual(typeof digest1, 'string', 'Digest should be a string');
        assert.strictEqual(digest1.length, 32, 'Digest should be 32 characters long');
        assert.match(digest1, /^[0-9a-f]{32}$/i, 'Digest should be a hex string');

        // Re‑calling digest without adding new entropy should give the same result
        assert.strictEqual(digest1, digest2, 'Digest should be deterministic between calls');

        done();
    });
});