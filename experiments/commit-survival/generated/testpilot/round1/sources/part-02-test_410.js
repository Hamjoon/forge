let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node-forge.random.pools[20].digest', function(done) {
        // Verify the pool exists and has a digest method
        const pool = node_forge.random.pools[20];
        assert.ok(pool, 'Expected pool at index 20 to exist');
        assert.equal(typeof pool.digest, 'function', 'Expected pool.digest to be a function');

        // Call digest and validate its type and length
        const firstDigest = pool.digest();
        assert.equal(typeof firstDigest, 'string', 'Digest should be a string');
        // The digest is a 20‑byte (SHA‑1) value, represented as a string of length 20
        assert.equal(firstDigest.length, 20, 'Digest string should be 20 characters long');

        // A second call should produce a different value (entropy changes)
        const secondDigest = pool.digest();
        assert.notEqual(firstDigest, secondDigest, 'Subsequent digests should differ');

        done();
    });
});