let mocha = require('mocha');
let assert = require('assert');
let node_forge = require('node-forge');

describe('test node_forge', function() {
    it('test node-forge.random.pools[6].digest', function(done) {
        // Obtain the digest object from the 7th entropy pool (index 6)
        const md = node_forge.random.pools[6].digest();

        // The digest object should expose the standard forge MD API
        assert.ok(md, 'Digest object should be truthy');
        assert.equal(typeof md.getBytes, 'function', 'Digest should have getBytes()');
        assert.equal(typeof md.toHex, 'function', 'Digest should have toHex()');

        // When no data has been added to the pool, the digest should be the hash of an empty string.
        // The default hash algorithm for the pool is SHA‑1, whose empty‑string hash is known.
        const expectedHex = 'da39a3ee5e6b4b0d3255bfef95601890afd80709';
        const actualHex = md.toHex();

        assert.equal(actualHex, expectedHex, 'Digest of empty pool should match SHA‑1 of empty string');

        // Also verify the byte length (SHA‑1 produces 20 bytes)
        const bytes = md.getBytes();
        assert.equal(bytes.length, 20, 'Digest byte length should be 20 for SHA‑1');

        done();
    });
});