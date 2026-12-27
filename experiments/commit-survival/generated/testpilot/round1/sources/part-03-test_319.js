let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');
describe('test node_forge', function() {
    it('test node_forge.random.pools[7].digest', function(done) {
        // Obtain the digest object from the 8th entropy pool (index 7)
        const poolDigest = node_forge.random.pools[7].digest();

        // The digest should be an object with a `digest` method
        assert.ok(poolDigest, 'Digest object should be truthy');
        assert.equal(typeof poolDigest.digest, 'function', 'Digest object should have a digest() method');

        // Calling the digest method should return a non‑empty string (the hash)
        const hash = poolDigest.digest();
        assert.ok(hash, 'Hash string should be truthy');
        assert.equal(typeof hash, 'string', 'Hash should be a string');
        // The hash length should be greater than zero (exact length depends on the algorithm, e.g., SHA‑256 => 32 bytes)
        assert.ok(hash.length > 0, 'Hash string should have non‑zero length');

        done();
    });
});