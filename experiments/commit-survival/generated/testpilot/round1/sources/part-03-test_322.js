let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function () {
    it('test node_forge.random.pools[7].digest', function (done) {
        // The 8th entropy pool (index 7) provides a `digest` method that returns the hash string directly.
        const hash = node_forge.random.pools[7].digest();

        // The hash should be a non‑empty string.
        assert.ok(hash, 'Hash string should be truthy');
        assert.equal(typeof hash, 'string', 'Hash should be a string');
        // The hash length should be greater than zero (exact length depends on the algorithm, e.g., SHA‑256 => 32 bytes)
        assert.ok(hash.length > 0, 'Hash string should have non‑zero length');

        done();
    });
});